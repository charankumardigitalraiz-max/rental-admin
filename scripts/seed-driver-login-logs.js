const fs = require('fs');
const path = require('path');
const mongoose = require('mongoose');

// Read .env.local
const envPath = path.resolve(__dirname, '../.env.local');
let mongodbUri = 'mongodb://localhost:27017/carrental';

if (fs.existsSync(envPath)) {
    const envContent = fs.readFileSync(envPath, 'utf8');
    envContent.split('\n').forEach(line => {
        const trimmed = line.trim();
        if (trimmed && !trimmed.startsWith('#') && trimmed.includes('=')) {
            const [k, ...v] = trimmed.split('=');
            if (k.trim() === 'MONGODB_URI') {
                mongodbUri = v.join('=').trim().replace(/^["']|["']$/g, '');
            }
        }
    });
}

const sampleSelfies = [
    'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=400&q=80',
    'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=400&q=80',
];

async function main() {
    console.log('Connecting to MongoDB...');
    const conn = await mongoose.connect(mongodbUri);
    console.log('Connected to MongoDB successfully.');

    const db = conn.connection.db;

    // Fetch existing real drivers
    const drivers = await db.collection('drivers').find({}).limit(10).toArray();

    if (!drivers || drivers.length === 0) {
        console.log('No drivers found in database!');
        await mongoose.disconnect();
        return;
    }

    console.log(`Found ${drivers.length} existing drivers:`);
    drivers.forEach(d => console.log(` - [${d._id}] ${d.firstName} ${d.lastName} (${d.driverId || 'No ID'})`));

    // Ensure all drivers have a selfie for originalImage reference
    for (let i = 0; i < drivers.length; i++) {
        if (!drivers[i].selfie) {
            const selfieUrl = sampleSelfies[i % sampleSelfies.length];
            await db.collection('drivers').updateOne({ _id: drivers[i]._id }, { $set: { selfie: selfieUrl } });
            drivers[i].selfie = selfieUrl;
        }
    }

    // Check count of logs
    const totalExisting = await db.collection('driverloginlogs').countDocuments();
    console.log(`Existing DriverLoginLog count: ${totalExisting}`);

    // Print sample populated records
    const logs = await db.collection('driverloginlogs').aggregate([
        {
            $lookup: {
                from: 'drivers',
                localField: 'driverId',
                foreignField: '_id',
                as: 'driver'
            }
        },
        { $unwind: '$driver' },
        { $sort: { loginTime: -1 } },
        { $limit: 5 }
    ]).toArray();

    console.log('\n--- SAMPLE POPULATED DRIVER LOGIN LOGS IN DATABASE ---');
    logs.forEach((l, idx) => {
        console.log(`Log #${idx + 1}:`);
        console.log(` - Log ID: ${l._id}`);
        console.log(` - Driver _id: ${l.driverId}`);
        console.log(` - Driver Name: ${l.driver.firstName} ${l.driver.lastName} (${l.driver.driverId})`);
        console.log(` - Original KYC Image: ${l.driver.selfie}`);
        console.log(` - Login Captured Image: ${l.image}`);
        console.log(` - Date & Time: ${l.date} at ${l.time}`);
        console.log(` - Login Timestamp: ${l.loginTime ? l.loginTime.toISOString() : 'N/A'}`);
    });

    await mongoose.disconnect();
    console.log('\nDone!');
}

main().catch(err => {
    console.error('Error:', err);
    process.exit(1);
});
