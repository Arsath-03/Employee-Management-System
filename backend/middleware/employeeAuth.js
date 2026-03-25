const jwt = require('jsonwebtoken');

module.exports = function(req, res, next) {
    // Get token from header
    const token = req.header('x-auth-token');

    // Check if no token
    if (!token) {
        return res.status(401).json({ msg: 'No token, authorization denied' });
    }

    // Verify token
    try {
        const decoded = jwt.verify(token, process.env.JWT_SECRET);
        
        // Check if this is an employee token (has employee property)
        if (!decoded.employee) {
            return res.status(401).json({ msg: 'Not authorized as employee' });
        }
        
        req.employee = decoded.employee;
        next();
    } catch (err) {
        res.status(401).json({ msg: 'Token is not valid' });
    }
};