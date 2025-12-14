/**
 * Quick test script to verify fpcalc installation
 * Usage: node scripts/test-fpcalc.js
 */

// Load environment variables
require('dotenv').config({ path: require('path').join(__dirname, '..', '.env') });

const fingerprintService = require('../services/fingerprint.service');

async function testFpcalc() {
  console.log('🧪 Testing fpcalc Installation\n');
  
  console.log('Checking fpcalc availability...');
  const available = await fingerprintService.checkFpcalcAvailable();
  
  if (available) {
    console.log('✅ fpcalc is available and working!');
    console.log('\nConfiguration:');
    console.log(`  FPCALC_PATH: ${process.env.FPCALC_PATH || 'Not set (using default: fpcalc)'}`);
    console.log(`  Using path: ${fingerprintService.fpcalcPath}`);
    console.log('\n✅ Ready for audio identification!');
    return true;
  } else {
    console.log('❌ fpcalc is not available');
    console.log('\nTroubleshooting:');
    console.log('1. Check if fpcalc.exe exists at the specified path');
    console.log('2. Verify FPCALC_PATH in server/.env file');
    console.log('3. Restart the server after setting environment variables');
    console.log('4. Check CHROMAPRINT_SETUP.md for detailed instructions');
    return false;
  }
}

testFpcalc()
  .then((success) => {
    process.exit(success ? 0 : 1);
  })
  .catch((error) => {
    console.error('Error:', error.message);
    process.exit(1);
  });

