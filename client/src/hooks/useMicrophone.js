/**
 * useMicrophone Hook
 * Handles microphone access, audio capture, and chunking for real-time processing
 */

import { useState, useEffect, useRef, useCallback } from 'react';

const useMicrophone = (options = {}) => {
  const {
    chunkDuration = 1000, // Duration of each chunk in milliseconds
    sampleRate = 16000, // Sample rate for audio (16kHz for Whisper)
    channels = 1, // Mono audio
    onChunk = null, // Callback when a chunk is ready
    onError = null, // Error callback
  } = options;

  const [isRecording, setIsRecording] = useState(false);
  const [isPaused, setIsPaused] = useState(false);
  const [hasPermission, setHasPermission] = useState(null);
  const [error, setError] = useState(null);

  const mediaStreamRef = useRef(null);
  const audioContextRef = useRef(null);
  const sourceNodeRef = useRef(null);
  const processorNodeRef = useRef(null);
  const chunkIntervalRef = useRef(null);
  const audioChunksRef = useRef([]);
  // Use refs for recording state to avoid closure issues in callbacks
  const isRecordingRef = useRef(false);
  const isPausedRef = useRef(false);

  /**
   * Request microphone permission
   */
  const requestPermission = useCallback(async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          sampleRate,
          channelCount: channels,
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
        },
      });

      setHasPermission(true);
      setError(null);
      return stream;
    } catch (err) {
      const errorMessage =
        err.name === 'NotAllowedError'
          ? 'Microphone permission denied. Please allow access to your microphone.'
          : err.name === 'NotFoundError'
          ? 'No microphone found. Please connect a microphone.'
          : `Failed to access microphone: ${err.message}`;

      setError(errorMessage);
      setHasPermission(false);
      if (onError) {
        onError(err);
      }
      throw err;
    }
  }, [sampleRate, channels, onError]);

  /**
   * Initialize audio context and processing
   */
  const initializeAudioContext = useCallback(
    async (stream) => {
      try {
        const AudioContext = window.AudioContext || window.webkitAudioContext;
        const audioContext = new AudioContext({ sampleRate });
        console.log(`🔊 Audio context created: sampleRate=${audioContext.sampleRate}, state=${audioContext.state}`);
        
        // Resume audio context if suspended (browser autoplay policy)
        if (audioContext.state === 'suspended') {
          console.log('⏸️  Audio context suspended, resuming...');
          await audioContext.resume();
          console.log(`✅ Audio context resumed, state: ${audioContext.state}`);
        }
        
        // Ensure audio context is running (critical for ScriptProcessorNode)
        if (audioContext.state !== 'running') {
          console.log('⚠️  Audio context not running, attempting to resume...');
          await audioContext.resume();
          console.log(`✅ Audio context state after resume: ${audioContext.state}`);
        }
        
        const source = audioContext.createMediaStreamSource(stream);
        console.log('📡 Media stream source created');
        console.log(`📊 Source mediaStream active: ${stream.active}, tracks: ${stream.getTracks().length}`);
        
        const processor = audioContext.createScriptProcessor(4096, channels, channels);
        console.log('⚙️  Script processor created: bufferSize=4096');
        console.log(`📊 Processor channelCount: ${processor.channelCount}, numberOfInputs: ${processor.numberOfInputs}, numberOfOutputs: ${processor.numberOfOutputs}`);

        // Buffer to accumulate audio data
        let audioBuffer = [];

        // Track frame count for periodic logging
        let frameCount = 0;
        let lastLogTime = Date.now();
        const LOG_INTERVAL = 2000; // Log every 2 seconds
        
        // Test if processor callback can be set
        console.log('🔧 Setting up onaudioprocess handler...');

        processor.onaudioprocess = (event) => {
          // Log first frame to confirm callback is firing
          if (frameCount === 0) {
            console.log('🎉 onaudioprocess callback FIRED! First frame received');
          }
          
          frameCount++;
          const now = Date.now();
          
          // Use refs to get current state (avoid closure issues)
          const currentlyRecording = isRecordingRef.current;
          const currentlyPaused = isPausedRef.current;
          
          if (!currentlyRecording || currentlyPaused) {
            if (frameCount <= 3) {
              console.log(`⏸️  Frame ${frameCount} skipped: isRecording=${currentlyRecording}, isPaused=${currentlyPaused}`);
            }
            return;
          }

          const inputData = event.inputBuffer.getChannelData(0);
          
          // Calculate audio level for debugging
          let maxAmplitude = 0;
          let sumSquares = 0;
          for (let i = 0; i < inputData.length; i++) {
            const abs = Math.abs(inputData[i]);
            if (abs > maxAmplitude) maxAmplitude = abs;
            sumSquares += inputData[i] * inputData[i];
          }
          const rms = Math.sqrt(sumSquares / inputData.length);
          
          // Log periodically to confirm processor is running
          if (now - lastLogTime >= LOG_INTERVAL) {
            console.log(`🎤 Audio processor active: frame=${frameCount}, samples=${inputData.length}, max=${maxAmplitude.toFixed(4)}, rms=${rms.toFixed(4)}`);
            lastLogTime = now;
          }
          
          // Always process frames (even silent ones) to send chunks to server
          const float32Array = new Float32Array(inputData.length);
          for (let i = 0; i < inputData.length; i++) {
            float32Array[i] = inputData[i];
          }

          audioBuffer.push(float32Array);
          
          // Check if we're actually getting audio data (lower threshold)
          const hasAudio = maxAmplitude > 0.0001; // Lower threshold
          
          if (hasAudio) {
            console.log(`🎤 Audio frame captured: ${inputData.length} samples, max=${maxAmplitude.toFixed(4)}, rms=${rms.toFixed(4)}, buffer: ${audioBuffer.length} frames`);
          }
        };

        // Connect nodes
        // Note: Don't connect processor to destination - it's not needed and can cause issues
        // The processor just needs to be in the chain to receive audio data
        source.connect(processor);
        // Create a dummy gain node to complete the chain without outputting to speakers
        const gainNode = audioContext.createGain();
        gainNode.gain.value = 0; // Mute output
        processor.connect(gainNode);
        gainNode.connect(audioContext.destination);
        console.log('🔗 Audio nodes connected (processor -> muted gain -> destination)');
        console.log(`📊 Audio context state: ${audioContext.state}`);
        console.log(`📊 Source connected: ${source.channelCount} channels`);
        console.log(`📊 Processor connected: ${processor.numberOfInputs} inputs, ${processor.numberOfOutputs} outputs`);
        
        // Verify processor handler is set
        console.log(`📊 Processor onaudioprocess handler: ${typeof processor.onaudioprocess}`);
        
        // Force audio context to resume (some browsers need this)
        if (audioContext.state === 'suspended') {
          console.log('⏸️  Audio context suspended after connection, resuming...');
          audioContext.resume().then(() => {
            console.log(`✅ Audio context resumed, state: ${audioContext.state}`);
          }).catch(err => {
            console.error('❌ Failed to resume audio context:', err);
          });
        }
        
        console.log('✅ Audio processing pipeline ready - waiting for audio data...');
        
        // Test callback after a short delay
        setTimeout(() => {
          console.log(`🔍 Diagnostic check after 1s: context=${audioContext.state}, processor=${processor ? 'exists' : 'missing'}, handler=${typeof processor.onaudioprocess}`);
          if (frameCount === 0) {
            console.warn('⚠️  No audio frames processed yet - processor may not be receiving data');
            console.warn('⚠️  This could indicate:');
            console.warn('   1. Audio context is suspended');
            console.warn('   2. Microphone stream is not active');
            console.warn('   3. ScriptProcessorNode compatibility issue');
          }
        }, 1000);

        audioContextRef.current = audioContext;
        sourceNodeRef.current = source;
        processorNodeRef.current = processor;

        // Process chunks at regular intervals
        chunkIntervalRef.current = setInterval(() => {
          // Use refs to get current state (avoid closure issues)
          if (!isRecordingRef.current || isPausedRef.current) {
            if (audioBuffer.length > 0) {
              console.log(`⏸️  Recording paused/stopped, clearing ${audioBuffer.length} buffered frames`);
              audioBuffer = [];
            }
            return;
          }

          if (audioBuffer.length === 0) {
            console.warn('⚠️  No audio data in buffer - microphone may not be capturing audio');
            return;
          }

          // Concatenate all buffered audio
          const totalLength = audioBuffer.reduce((sum, chunk) => sum + chunk.length, 0);
          console.log(`📦 Processing chunk: ${audioBuffer.length} frames, ${totalLength} samples`);
          
          const concatenated = new Float32Array(totalLength);
          let offset = 0;

          audioBuffer.forEach((chunk) => {
            concatenated.set(chunk, offset);
            offset += chunk.length;
          });

          // Convert Float32Array to Int16Array (PCM format)
          const pcmData = new Int16Array(concatenated.length);
          for (let i = 0; i < concatenated.length; i++) {
            // Clamp and convert to 16-bit integer
            const s = Math.max(-1, Math.min(1, concatenated[i]));
            pcmData[i] = s < 0 ? s * 0x8000 : s * 0x7fff;
          }

          // Convert to Blob
          const audioBlob = new Blob([pcmData.buffer], { type: 'audio/pcm' });
          const duration = (concatenated.length / sampleRate) * 1000;

          console.log(`✅ Chunk ready: ${duration.toFixed(0)}ms, ${audioBlob.size} bytes`);

          // Call callback with chunk
          if (onChunk) {
            onChunk({
              data: audioBlob,
              timestamp: Date.now(),
              duration,
              sampleRate,
              channels,
            });
          } else {
            console.error('❌ onChunk callback is not defined!');
          }

          // Clear buffer
          audioBuffer = [];
        }, chunkDuration);

        return { audioContext, source, processor };
      } catch (err) {
        setError(`Failed to initialize audio context: ${err.message}`);
        if (onError) {
          onError(err);
        }
        throw err;
      }
    },
    [isRecording, isPaused, chunkDuration, sampleRate, channels, onChunk, onError]
  );

  /**
   * Start recording
   */
  const startRecording = useCallback(async () => {
    try {
      if (isRecording) {
        console.warn('⚠️  Already recording');
        return;
      }

      console.log('🎤 Requesting microphone access...');

      // Request permission if not already granted
      if (!hasPermission) {
        console.log('📱 Requesting new microphone permission...');
        const stream = await requestPermission();
        mediaStreamRef.current = stream;
        console.log('✅ Microphone permission granted');
      } else if (mediaStreamRef.current) {
        console.log('✅ Reusing existing microphone stream');
      } else {
        console.log('📱 Requesting microphone permission again...');
        const stream = await requestPermission();
        mediaStreamRef.current = stream;
        console.log('✅ Microphone permission granted');
      }

      // Verify stream is active
      if (mediaStreamRef.current) {
        const tracks = mediaStreamRef.current.getTracks();
        console.log(`📊 Microphone tracks: ${tracks.length}`);
        tracks.forEach((track, index) => {
          console.log(`   Track ${index}: ${track.label}, enabled: ${track.enabled}, readyState: ${track.readyState}`);
        });
      }

      // Initialize audio context
      console.log('🔧 Initializing audio context...');
      await initializeAudioContext(mediaStreamRef.current);
      console.log('✅ Audio context initialized');

      setIsRecording(true);
      setIsPaused(false);
      // Update refs immediately so callbacks can access current state
      isRecordingRef.current = true;
      isPausedRef.current = false;
      setError(null);
      console.log('✅ Recording started successfully');
    } catch (err) {
      console.error('❌ Failed to start recording:', err);
      setError(err.message);
      setIsRecording(false);
      isRecordingRef.current = false;
      if (onError) {
        onError(err);
      }
    }
  }, [isRecording, hasPermission, requestPermission, initializeAudioContext, onError]);

  /**
   * Stop recording
   */
  const stopRecording = useCallback(() => {
    if (!isRecording) {
      return;
    }

    // Clear interval
    if (chunkIntervalRef.current) {
      clearInterval(chunkIntervalRef.current);
      chunkIntervalRef.current = null;
    }

    // Stop audio processing
    if (processorNodeRef.current) {
      processorNodeRef.current.disconnect();
      processorNodeRef.current = null;
    }

    if (sourceNodeRef.current) {
      sourceNodeRef.current.disconnect();
      sourceNodeRef.current = null;
    }

    if (audioContextRef.current) {
      audioContextRef.current.close();
      audioContextRef.current = null;
    }

    // Stop media stream tracks
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }

    setIsRecording(false);
    setIsPaused(false);
    isRecordingRef.current = false;
    isPausedRef.current = false;
    audioChunksRef.current = [];
  }, [isRecording]);

  /**
   * Pause recording
   */
  const pauseRecording = useCallback(() => {
    if (isRecording && !isPaused) {
      setIsPaused(true);
      isPausedRef.current = true;
    }
  }, [isRecording, isPaused]);

  /**
   * Resume recording
   */
  const resumeRecording = useCallback(() => {
    if (isRecording && isPaused) {
      setIsPaused(false);
      isPausedRef.current = false;
    }
  }, [isRecording, isPaused]);

  /**
   * Cleanup on unmount
   */
  useEffect(() => {
    return () => {
      stopRecording();
    };
  }, [stopRecording]);

  return {
    isRecording,
    isPaused,
    hasPermission,
    error,
    startRecording,
    stopRecording,
    pauseRecording,
    resumeRecording,
    requestPermission,
  };
};

export default useMicrophone;

