require('dotenv').config();
const mongoose = require('mongoose');
const Admin = require('../src/models/Admin');

const seedAdmin = async () => {
  try {
    // Connect to MongoDB
    if (!process.env.MONGODB_URI) {
      console.error('❌ MONGODB_URI not found in environment variables');
      console.log('💡 Please create a .env file with MONGODB_URI');
      process.exit(1);
    }

    await mongoose.connect(process.env.MONGODB_URI);
    console.log('✅ Connected to MongoDB');

    // Check if admin already exists
    const existingAdmin = await Admin.findOne({
      email: 'admin@example.com',
    });

    if (existingAdmin) {
      console.log('⚠️  Admin user already exists');
      console.log('   Email: admin@example.com');
      await mongoose.disconnect();
      process.exit(0);
    }

    // Create admin user
    const admin = new Admin({
      email: 'admin@example.com',
      password: 'admin123', // Will be hashed by pre-save hook
      role: 'super_admin',
    });

    await admin.save();
    console.log('✅ Admin user created successfully');
    console.log('   Email: admin@example.com');
    console.log('   Password: admin123');
    console.log('   Role: super_admin');
    console.log('\n⚠️  Please change the default password after first login!');

    await mongoose.disconnect();
    process.exit(0);
  } catch (error) {
    console.error('❌ Error seeding admin:', error);
    await mongoose.disconnect();
    process.exit(1);
  }
};

seedAdmin();

