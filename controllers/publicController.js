const feedbackService = require('../services/feedbackService');

exports.renderIndex = (req, res) => {
    res.render('index', { message: req.session.message });
    req.session.message = null; // Clear message after displaying
};

exports.submitFeedback = async (req, res) => {
    const { feedback } = req.body;
    if (feedback) {
        await feedbackService.addFeedback(feedback);
        req.session.message = '您的意见已提交，等待审核。';
    }
    res.redirect('/');
};

exports.showFeedback = async (req, res) => {
    const feedbackList = await feedbackService.getAllFeedback();
    res.render('feedback', { feedback_list: feedbackList });
};
