const express = require('express');
const { classify } = require('../controllers/classification.controller');

const router = express.Router();
router.post('/classify', classify);

module.exports = router;
