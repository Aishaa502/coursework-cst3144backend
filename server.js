//import required modules
const express = require('express');
const { MongoClient, ObjectId } = require('mongodb');
const path = require("path");

const app = express();

app.use(express.json()); // for parsing application/json
app.set('port',3000);

//Configure CORS
app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Methods', 'GET,HEAD,OPTIONS,POST,PUT,DELETE');
    res.setHeader('Access-Control-Allow-Headers',
        'Origin, Accept, X-Requested-With, Content-Type');
 
    if (req.method === 'OPTIONS') {
        return res.sendStatus(200);
    }

    next();
});

//Connect to MongoDB
const uri = process.env.MONGODB_URI;
const client = new MongoClient(uri); //create a mongoDB client to manage DB connection.
let db;

async function startServer() {
    try {
        await client.connect();

        console.log("Connected successfully to MongoDB");
        db = client.db('classscout');
        
         // the 'logger' middleware
        app.use(function(req, res, next) {
            console.log("Request method" + req.method);
            console.log("Request URL: " + req.url);
            console.log("Request date: " + new Date()); //log incoming requests
            next();
        });

         // Static file server middleware
        app.use('/images', express.static(
            path.join(__dirname, 'images')
        ));

         // Handle missing images
        app.use('/images', (req, res) => {
            res.status(404).send({ error: "Image file not found" });
        });

        //Get lessons
        app.get('/lessons', async (req, res, next) => {
            try {
                const results = await db.collection('lesson').find({}).toArray();
                res.send(results);
            } catch (error) {
                next(error);
            }
        });

         //Update an existing lesson 
        app.put('/lesson/:id', async (req, res, next) => {
            try {
                if (!ObjectId.isValid(req.params.id)) {
                    return res.status(400).send({ error: "Invalid ID objectID" });
                }
                const result = await db.collection('lesson').updateOne(
                    { _id: new ObjectId(req.params.id) },
                    { $set: req.body }
                );
                res.send(result.matchedCount === 1 ? { message: "Document updated successfully" } : { message: "No document found with the given ID" });
            } catch (error) {
                next(error);
            }
        });

        // Search lessons
        app.get('/search/:query', async (req, res, next) => {
            try {
                const searchQuery = req.params.query;

                const results = await db.collection('lesson').find({
                    $or: [
                        { subject: { $regex: searchQuery, $options: 'i' } },
                        { location: { $regex: searchQuery, $options: 'i' } },
                        {
                            $expr: {
                                $regexMatch: {
                                    input: { $toString: '$price' },
                                    regex: searchQuery,
                                    options: 'i'
                                }
                            }
                        },
                        {
                            $expr: {
                                $regexMatch: {
                                    input: { $toString: '$space' },
                                    regex: searchQuery,
                                    options: 'i'
                                }
                            }
                        }
                    ]
                }).toArray();

                res.send(results);

            } catch (error) {
                next(error);
            }
        });

        // Get all teachers
        app.get('/teachers', async (req, res, next) => {
            try {
                const results = await db.collection('teachers')
                    .find({})
                    .toArray();

                res.send(results);

            } catch (error) {
                next(error);
            }
        });

     // Get lessons taught by a specific teacher
        app.get('/teachers/:id/lessons', async (req, res, next) => {
            try {

                if (!ObjectId.isValid(req.params.id)) {
                    return res.status(400).send({
                        error: "Invalid teacher ID"
                    });
                }

                const teacherId = new ObjectId(req.params.id);

                const results = await db.collection('lesson')
                    .find({ teacherId: teacherId })
                    .toArray();

                res.send(results);

            } catch (error) {
                next(error);
            }
        });

        //save order to order collection
        app.post('/orders', async (req, res, next) => {
            try {
                const order = {
                    firstName: req.body.firstName,
                    lastName: req.body.lastName,
                    phone: req.body.phone,
                    coursetaken: req.body.coursetaken.map(course => ({
                        lessonID: new ObjectId(course.lessonID),
                        subject: course.subject,
                        quantity: course.quantity
                    })),
                    totalCourses: req.body.coursetaken.reduce(
                        (total, course) => total + course.quantity, 0
                    ),
                    address: req.body.address,
                    city: req.body.city,
                    zip: req.body.zip,
                    gift: req.body.gift,
                    method: req.body.method,
                    orderDate: new Date()
                };

                const result = await db.collection('order').insertOne(order);

                res.send({
                    message: "Order submitted successfully",
                    orderID: result.insertedId
                });

            } catch (error) {
                next(error);
            }
        });

        // Get enrolment number for a lesson
        app.get('/enrolment/:lessonid', async (req, res, next) => {
            try {

                if (!ObjectId.isValid(req.params.lessonid)) {
                    return res.status(400).send({
                        error: "Invalid lesson ID"
                    });
                }

                const lessonID = new ObjectId(req.params.lessonid);

                const orders = await db.collection('order').find({
                    "coursetaken.lessonID": lessonID
                }).toArray();

                let enrolment = 0;

                orders.forEach(order => {
                    order.coursetaken.forEach(course => {

                        if (course.lessonID.equals(lessonID)) {
                            enrolment = enrolment + course.quantity;
                        }

                    });
                });

                res.send({
                    lessonID: req.params.lessonid,
                    enrolment: enrolment
                });

            } catch (error) {
                next(error);
            }
        });

        //Error handling middleware
        app.use((err, req, res, next) => {
            console.error(err);
            res.status(500).send({ error: "Server error" });
        });

        //Port environment
        const port = process.env.PORT || 3000;

        app.listen(port, () => {
            console.log(`Express.js server is running on port ${port}`);
        });
    
} catch (error) {
        console.error('MongoDB connection failed:', error);
    } finally {
    }
}

startServer();