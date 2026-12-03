// Connect to MongoDB
const { MongoClient } = require('mongodb');

const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri);

const database = 'classscout';

// Lesson data
const lesson = [
    {
        subject: 'Pottery and Crafts',
        location: 'Dubai Marina',
        price: 20,
        space: 10,
        rating: 3,
        image: '/images/pottery.png',
    },

    {
        subject: 'swimming Lessons',
        location: 'JBR',
        price: 25,
        space: 10,
        rating: 4,
        image: '/images/swimming.png'
    },

    {
        subject: 'Guitar Lessons',
        location: 'Al-Quoz',
        price: 30,
        space: 10,
        rating: 5,
        image: '/images/guitar.png'
    },

    {
        subject: 'piano Classes',
        location: 'Al-sufuoh',
        price: 15,
        space: 10,
        rating: 4,
        image: '/images/piano.png'
    },

    {
        subject: 'Cooking Classes',
        location: 'Downtown Dubai',
        price: 35,
        space: 10,
        rating: 3,
        image: '/images/cooking.png' 
    },

    {
        subject: 'Photography Classes',
        location: 'Jumeirah Beach',
        price: 40,
        space: 10,
        rating: 4,
        image: '/images/photography.png' 
    },

    {
        subject: 'Dance Classes',
        location: 'Business Bay',
        price: 25,
        space: 10,
        rating: 5,
        image: '/images/dance.png'       
    },

    {
        subject: 'Painting Classes',
        location: 'Bur Dubai',
        price: 30,
        space: 10,
        rating: 4,
        image: '/images/painting.png'    
    },

    {
        subject: 'Martial Arts Training',
        location: 'Emaar Beachfront',
        price: 20,
        space: 10,
        rating: 5,
        image: '/images/martial.png'    
    },

    {
        subject: 'French Classes',
        location: 'Business Bay',
        price: 15,
        space: 10,
        rating: 3,
        image: '/images/french.png'
    }
];

//teachers data
const teachers = [
    {
        FirstName: 'jessica',
        LastName: 'smith',
        email: 'jessica.smith@gmail.com',
        lessons: ['Pottery and Crafts']
    },

    {
        FirstName: 'john',
        LastName: 'doe',
        email: 'john.doe@gmail.com',
        lessons: ['swimming Lessons']
    },

    {
        FirstName: 'emily',
        LastName: 'johnson',
        email: 'emily.johnson@gmail.com',
        lessons: ['Guitar Lessons', 'piano Classes']
    },

    {
        FirstName: 'michael',
        LastName: 'brown',
        email: 'michaelbrown@gmail.com',
        lessons: ['Cooking Classes']
    },

    {
        FirstName:'channel',
        LastName:'bootswa',
        email: 'channelbootswa@gmail.com',
        lessons: ['Photography Classes', 'Dance Classes']
    },

    {
        FirstName:'regina',
        LastName:'damson',
        email: 'reginadamson@gmail.com',
        lessons: ['Painting Classes', 'French Classes']
    },

    {
        FirstName:'kobi',
        LastName:'bryan',
        email: 'kobibryan@gmail.com',
        lessons: ['Martial Arts Training']
    }
];

// Seed database
async function seedDB() {
    try {
        await client.connect();

        const db = client.db(database);
        console.log('Connected to MongoDB');

        console.log('Clearing existing lessons');
        await db.collection('lesson').deleteMany({});
        
        console.log('Inserting lessons');
        await db.collection('lesson').insertMany(lesson);

        await db.collection('teachers').deleteMany({});
        const teacherResult = await db.collection('teachers').insertMany(teachers);

        // Get all teachers
        const allTeachers = await db.collection('teachers').find({}).toArray();

        // Connect teachers to lessons
        for (let teacher of allTeachers) {

            for (let lessonName of teacher.lessons) {

                await db.collection('lesson').updateOne(
                    { subject: lessonName },
                    { $set: { teacherId: teacher._id } }
                );

            }
        }
        console.log('Teachers inserted and connected to lessons!');
        console.log('Database seeding completed!');  

        // Display database seeding summary
        const lessonCount = await db.collection('lesson').countDocuments();
        const teacherCount = await db.collection('teachers').countDocuments();

        console.log("Database seeding summary:");
        console.log(`Total lessons: ${lessonCount}`);
        console.log(`Total teachers: ${teacherCount}`);

    } catch (error) {
        console.error('Error seeding database:', error);

    } finally {
        await client.close();
    }
}

seedDB();