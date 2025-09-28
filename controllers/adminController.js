const feedbackService = require('../services/feedbackService');

exports.renderAdminLogin = (req, res) => {
    res.render('admin_login', { message: req.session.message });
    req.session.message = null; // Clear message after displaying
};

exports.adminLogin = (req, res) => {
    const { username, password } = req.body;
    if (username === process.env.ADMIN_USERNAME && password === process.env.ADMIN_PASSWORD) {
        req.session.loggedIn = true;
        req.session.message = '登录成功！';
        res.redirect('/admin/dashboard');
    } else {
        req.session.message = '用户名或密码错误。';
        res.redirect('/admin/login');
    }
};

exports.adminLogout = (req, res) => {
    req.session.destroy(err => {
        if (err) {
            console.error('Error destroying session:', err);
        }
        res.redirect('/admin/login');
    });
};

exports.renderAdminDashboard = async (req, res) => {
    const feedbackList = await feedbackService.getAllFeedback();
    res.render('admin_dashboard', { feedback_list: feedbackList, message: req.session.message });
    req.session.message = null; // Clear message after displaying
};

exports.deleteFeedback = async (req, res) => {
    const { id } = req.params;
    await feedbackService.deleteFeedback(id);
    req.session.message = '意见已删除。';
    res.redirect('/admin/dashboard');
};

exports.approveFeedback = async (req, res) => {
    const { id } = req.params;
    await feedbackService.updateFeedbackStatus(id, 'approved');
    req.session.message = '意见已通过。';
    res.redirect('/admin/dashboard');
};

exports.flagFeedback = async (req, res) => {
    const { id } = req.params;
    await feedbackService.updateFeedbackStatus(id, 'flagged');
    req.session.message = '意见已标记。';
    res.redirect('/admin/dashboard');
};
