const express = require('express');
const router = express.Router();
const adminController = require('../controllers/adminController');

// Middleware to check if admin is logged in
function loginRequired(req, res, next) {
    if (!req.session.loggedIn) {
        req.session.message = '请先登录以访问此页面。';
        return res.redirect('/admin/login');
    }
    next();
}

router.get('/login', adminController.renderAdminLogin);
router.post('/login', adminController.adminLogin);
router.get('/logout', adminController.adminLogout);

// All routes below this will require login
router.use(loginRequired);

router.get('/dashboard', adminController.renderAdminDashboard);
router.get('/delete/:id', adminController.deleteFeedback);
router.get('/approve/:id', adminController.approveFeedback);
router.get('/flag/:id', adminController.flagFeedback);

module.exports = router;
