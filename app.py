from flask import Flask, render_template, request, redirect, url_for, session, flash
import uuid
import os
import json

DATA_FILE = 'feedback.json'

app = Flask(__name__)
app.secret_key = os.environ.get('SECRET_KEY', 'a_default_secret_key_if_not_set') # 从环境变量读取密钥

ADMIN_USERNAME = os.environ.get('ADMIN_USERNAME', 'admin') # 从环境变量读取管理员用户名
ADMIN_PASSWORD = os.environ.get('ADMIN_PASSWORD', 'password') # 从环境变量读取管理员密码

# 简单的内存存储，用于原型
# feedback_list 中的每个意见将是一个字典：{'id': '...', 'content': '...', 'status': 'pending'}
# status 可以是 'pending', 'approved', 'flagged'

def load_feedback():
    if os.path.exists(DATA_FILE):
        with open(DATA_FILE, 'r', encoding='utf-8') as f:
            try:
                return json.load(f)
            except json.JSONDecodeError:
                return []
    return []

def save_feedback(feedback_data):
    with open(DATA_FILE, 'w', encoding='utf-8') as f:
        json.dump(feedback_data, f, ensure_ascii=False, indent=4)

feedback_list = load_feedback()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/submit_feedback', methods=['POST'])
def submit_feedback():
    if request.method == 'POST':
        feedback_content = request.form['feedback']
        if feedback_content:
            new_feedback = {
                'id': str(uuid.uuid4()),
                'content': feedback_content,
                'status': 'pending' # 默认状态为待处理
            }
            feedback_list.append(new_feedback)
            save_feedback(feedback_list)
            flash('您的意见已提交，等待审核。')
    return redirect(url_for('index'))

@app.route('/feedback')
def show_feedback():
    # 定义排序优先级
    status_order = {'approved': 0, 'flagged': 1, 'pending': 2}

    # 对留言进行排序
    sorted_feedback = sorted(feedback_list, key=lambda f: status_order.get(f['status'], 99))

    return render_template('feedback.html', feedback_list=sorted_feedback)

# --- 管理员功能 ---

def login_required(f):
    from functools import wraps
    @wraps(f)
    def decorated_function(*args, **kwargs):
        if 'logged_in' not in session or not session['logged_in']:
            flash('请先登录以访问此页面。')
            return redirect(url_for('admin_login'))
        return f(*args, **kwargs)
    return decorated_function

@app.route('/admin/login', methods=['GET', 'POST'])
def admin_login():
    if request.method == 'POST':
        username = request.form['username']
        password = request.form['password']
        if username == ADMIN_USERNAME and password == ADMIN_PASSWORD:
            session['logged_in'] = True
            flash('登录成功！')
            return redirect(url_for('admin_dashboard'))
        else:
            flash('用户名或密码错误。')
    return render_template('admin_login.html')

@app.route('/admin/logout')
def admin_logout():
    session.pop('logged_in', None)
    flash('您已退出登录。')
    return redirect(url_for('admin_login'))

@app.route('/admin/dashboard')
@login_required
def admin_dashboard():
    return render_template('admin_dashboard.html', feedback_list=feedback_list)

@app.route('/admin/delete/<string:feedback_id>')
@login_required
def delete_feedback(feedback_id):
    global feedback_list
    feedback_list = [f for f in feedback_list if f['id'] != feedback_id]
    save_feedback(feedback_list)
    flash('意见已删除。')
    return redirect(url_for('admin_dashboard'))

@app.route('/admin/approve/<string:feedback_id>')
@login_required
def approve_feedback(feedback_id):
    for feedback in feedback_list:
        if feedback['id'] == feedback_id:
            feedback['status'] = 'approved'
            save_feedback(feedback_list)
            flash('意见已通过。')
            break
    return redirect(url_for('admin_dashboard'))

@app.route('/admin/flag/<string:feedback_id>')
@login_required
def flag_feedback(feedback_id):
    for feedback in feedback_list:
        if feedback['id'] == feedback_id:
            feedback['status'] = 'flagged'
            save_feedback(feedback_list)
            flash('意见已标记。')
            break
    return redirect(url_for('admin_dashboard'))

if __name__ == '__main__':
    app.run(debug=True, host='0.0.0.0')
