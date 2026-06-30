const bodyParser = require('body-parser');
const express = require('express');
const morgan = require('morgan');
const cors = require('cors');
const mongoose = require('mongoose');
require('dotenv').config()

const app = express();
const PORT = process.env.PORT || 3000;

app.use(bodyParser.json());
app.use(morgan('tiny'));
app.use(cors());
// app.options('*', cors());

const authRoutes = require('./routes/auth');
const productRoutes = require('./routes/products');

app.use(`${process.env.API_URL}/`, authRoutes);


mongoose.connect(process.env.DATABASE_URL, {
//   useNewUrlParser: true,
//   useUnifiedTopology: true,
})
  .then(() => console.log('Connected to MongoDB'))
  .catch((err) => console.error('Error connecting to MongoDB:', err));

app.listen(PORT, () => {
  console.log(`Server is running on port ${PORT}`);
});

app.get('/', (req, res) => {
//   res.send('Hello, World!');
    res.send('<h1>Parfois API</h1><p>Welcome to the Parfois API. This is a simple Express server.</p>');
});
