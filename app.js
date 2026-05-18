// --- IndexedDB Helper for Large Videos ---
        const dbService = {
            dbName: 'PorwalVideoDB',
            version: 1,
            storeName: 'videos',

            openDB() {
                return new Promise((resolve, reject) => {
                    const request = indexedDB.open(this.dbName, this.version);
                    request.onupgradeneeded = (event) => {
                        const db = event.target.result;
                        if (!db.objectStoreNames.contains(this.storeName)) {
                            db.createObjectStore(this.storeName, { keyPath: 'id' });
                        }
                    };
                    request.onsuccess = (event) => resolve(event.target.result);
                    request.onerror = (event) => reject(event.target.error);
                });
            },

            async addVideo(videoObj) {
                const db = await this.openDB();
                return new Promise((resolve, reject) => {
                    const transaction = db.transaction([this.storeName], 'readwrite');
                    const store = transaction.objectStore(this.storeName);
                    const request = store.add(videoObj);
                    request.onsuccess = () => resolve(request.result);
                    request.onerror = () => reject(request.error);
                });
            },

            async getAllVideos() {
                const db = await this.openDB();
                return new Promise((resolve, reject) => {
                    const transaction = db.transaction([this.storeName], 'readonly');
                    const store = transaction.objectStore(this.storeName);
                    const request = store.getAll();
                    request.onsuccess = () => resolve(request.result);
                    request.onerror = () => reject(request.error);
                });
            },

            async deleteVideo(id) {
                const db = await this.openDB();
                return new Promise((resolve, reject) => {
                    const transaction = db.transaction([this.storeName], 'readwrite');
                    const store = transaction.objectStore(this.storeName);
                    const request = store.delete(id);
                    request.onsuccess = () => resolve();
                    request.onerror = () => reject(request.error);
                });
            }
        };

        // --- Data & State Management ---
        const app = {
            state: {
                currentUser: null,
                currentPage: 'home',
                courseFilter: 'All', 
                data: {
                    // Initial Default Courses as requested
                    courses: [
                        { id: 1, name: "MS-CIT", desc: "Microsoft Certified IT Professional basics", duration: 3, level: "Beginner", category: "Basic" },
                        { id: 2, name: "C & C++ Programming", desc: "Fundamentals of procedural programming", duration: 8, level: "Intermediate", category: "Basic" },
                        { id: 3, name: "Scratch Coding", desc: "Visual programming for kids and beginners", duration: 4, level: "Beginner", category: "Basic" },
                        { id: 4, name: "Web Development Bootcamp", desc: "Master HTML, CSS, JS & React", duration: 12, level: "Intermediate", category: "Advanced" },
                        { id: 5, name: "Data Science with Python", desc: "Learn Pandas, NumPy, ML", duration: 16, level: "Advanced", category: "Advanced" },
                        { id: 6, name: "Financial Accounting", desc: "Tally Prime, GST, and Balance Sheets", duration: 6, level: "Beginner", category: "Finance" },
                        { id: 7, name: "Stock Market Basics", desc: "Trading, Investing and Analysis", duration: 8, level: "Intermediate", category: "Finance" }
                    ],
                    students: [
                        { id: "STU001", name: "John Doe", email: "john@example.com", phone: "9876543210", courseId: 1, password: "student123" },
                        { id: "STU002", name: "Jane Smith", email: "jane@example.com", phone: "9123456789", courseId: 2, password: "student123" }
                    ],
                    trainers: [
                        { id: "trainer1", name: "Mike Ross", email: "mike@example.com", spec: "Full Stack", courseId: 4, password: "trainer123" },
                        { id: "trainer2", name: "Harvey Specter", email: "harvey@example.com", spec: "Backend", courseId: 5, password: "trainer123" }
                    ],
                    attendance: []
                },
                videos: [] // Will be loaded from IndexedDB
            },

            async init() {
                // Load Text Data from LocalStorage
                const savedData = localStorage.getItem('porwalTechData');
                if (savedData) {
                    const parsed = JSON.parse(savedData);
                    // Merge carefully to keep default courses if local storage is empty/old, 
                    // but prioritize local storage if user added courses.
                    if(parsed.courses && parsed.courses.length > 0) {
                         this.state.data.courses = parsed.courses;
                    }
                    if(parsed.students) this.state.data.students = parsed.students;
                    if(parsed.trainers) this.state.data.trainers = parsed.trainers;
                    if(parsed.attendance) this.state.data.attendance = parsed.attendance;
                }

                // Load Videos from IndexedDB
                try {
                    this.state.videos = await dbService.getAllVideos();
                } catch (e) {
                    console.error("Failed to load videos", e);
                }

                this.render();
            },

            saveTextData() {
                localStorage.setItem('porwalTechData', JSON.stringify({
                    courses: this.state.data.courses,
                    students: this.state.data.students,
                    trainers: this.state.data.trainers,
                    attendance: this.state.data.attendance
                }));
            },

            navigate(page) {
                this.state.currentPage = page;
                this.render();
                window.scrollTo(0, 0);
            },

            setFilter(category) {
                this.state.courseFilter = category;
                this.render();
            },

            render() {
                const main = document.getElementById('main-content');
                const navLogin = document.getElementById('nav-login-btn');
                const userMenu = document.getElementById('user-menu');
                const userNameDisplay = document.getElementById('user-name-display');
                const navAdminLink = document.getElementById('nav-admin-link');
                const navTrainerLink = document.getElementById('nav-trainer-link');
                const navStudentLink = document.getElementById('nav-student-link');

                if (this.state.currentUser) {
                    navLogin.classList.add('hidden');
                    userMenu.classList.remove('hidden');
                    userNameDisplay.textContent = `${this.state.currentUser.data.name || this.state.currentUser.data.id}`;
                    
                    if (this.state.currentUser.role === 'admin') {
                        navAdminLink.classList.remove('hidden');
                        navTrainerLink.classList.add('hidden');
                        navStudentLink.classList.add('hidden');
                    } else if (this.state.currentUser.role === 'trainer') {
                        navAdminLink.classList.add('hidden');
                        navTrainerLink.classList.remove('hidden');
                        navStudentLink.classList.add('hidden');
                    } else if (this.state.currentUser.role === 'student') {
                        navAdminLink.classList.add('hidden');
                        navTrainerLink.classList.add('hidden');
                        navStudentLink.classList.remove('hidden');
                    }
                } else {
                    navLogin.classList.remove('hidden');
                    userMenu.classList.add('hidden');
                    navAdminLink.classList.add('hidden');
                    navTrainerLink.classList.add('hidden');
                    navStudentLink.classList.add('hidden');
                }

                switch(this.state.currentPage) {
                    case 'home': main.innerHTML = this.views.home(); break;
                    case 'courses': main.innerHTML = this.views.courses(); break;
                    case 'admin-dashboard': 
                        if(!this.checkAuth('admin')) return;
                        main.innerHTML = this.views.adminDashboard(); 
                        break;
                    case 'trainer-dashboard': 
                        if(!this.checkAuth('trainer')) return;
                        main.innerHTML = this.views.trainerDashboard(); 
                        break;
                    case 'student-dashboard': 
                        if(!this.checkAuth('student')) return;
                        main.innerHTML = this.views.studentDashboard(); 
                        break;
                    default: main.innerHTML = this.views.home();
                }
            },

            checkAuth(role) {
                if (!this.state.currentUser) { this.openLoginModal(); return false; }
                if (this.state.currentUser.role !== role) { alert("Unauthorized access."); this.navigate('home'); return false; }
                return true;
            },

            views: {
                home() {
                    return `
                        <div class="relative bg-white overflow-hidden">
                            <div class="max-w-7xl mx-auto">
                                <div class="relative z-10 pb-8 bg-white sm:pb-16 md:pb-20 lg:max-w-2xl lg:w-full lg:pb-28 xl:pb-32 pt-20 px-4 sm:px-6 lg:px-8">
                                    <main class="mt-10 mx-auto max-w-7xl sm:mt-12 md:mt-16 lg:mt-20 xl:mt-28">
                                        <div class="sm:text-center lg:text-left">
                                            <h1 class="text-4xl tracking-tight font-extrabold text-gray-900 sm:text-5xl md:text-6xl">
                                                <span class="block xl:inline">Unlock Your Potential with</span>
                                                <span class="block text-indigo-600 xl:inline">World-Class Tech Education</span>
                                            </h1>
                                            <p class="mt-3 text-base text-gray-500 sm:mt-5 sm:text-lg sm:max-w-xl sm:mx-auto md:mt-5 md:text-xl lg:mx-0">
                                                From Basic Computer Skills to Advanced Finance & Coding. We have the right course for you.
                                            </p>
                                            <div class="mt-5 sm:mt-8 sm:flex sm:justify-center lg:justify-start">
                                                <div class="rounded-md shadow">
                                                    <button onclick="app.navigate('courses')" class="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-white bg-indigo-600 hover:bg-indigo-700 md:py-4 md:text-lg md:px-10 transition transform hover:-translate-y-1">
                                                        Explore Courses
                                                    </button>
                                                </div>
                                                <div class="mt-3 sm:mt-0 sm:ml-3">
                                                    <button onclick="app.openLoginModal()" class="w-full flex items-center justify-center px-8 py-3 border border-transparent text-base font-medium rounded-md text-indigo-700 bg-indigo-100 hover:bg-indigo-200 md:py-4 md:text-lg md:px-10 transition">
                                                        Start Learning
                                                    </button>
                                                </div>
                                            </div>
                                        </div>
                                    </main>
                                </div>
                            </div>
                            <div class="lg:absolute lg:inset-y-0 lg:right-0 lg:w-1/2 hero-gradient flex items-center justify-center overflow-hidden">
                                <img src="https://image.qwenlm.ai/public_source/513dff1b-a548-4909-b4d9-197cd3413964/1fcc200bf-c16f-41c8-a81f-a5f2f6338c87.png" alt="Students learning online" class="object-cover w-full h-full opacity-90 mix-blend-overlay">
                                <div class="absolute inset-0 bg-gradient-to-r from-indigo-600/20 to-purple-600/20"></div>
                            </div>
                        </div>
                        <div class="py-12 bg-gray-50">
                            <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
                                <div class="lg:text-center">
                                    <h2 class="text-base text-indigo-600 font-semibold tracking-wide uppercase">Why Choose Us?</h2>
                                    <p class="mt-2 text-3xl leading-8 font-extrabold tracking-tight text-gray-900 sm:text-4xl">A better way to learn</p>
                                </div>
                                <div class="mt-10">
                                    <dl class="space-y-10 md:space-y-0 md:grid md:grid-cols-3 md:gap-x-8 md:gap-y-10">
                                        <div class="relative group">
                                            <dt><div class="absolute flex items-center justify-center h-12 w-12 rounded-md bg-indigo-500 text-white text-2xl group-hover:scale-110 transition-transform">🎯</div><p class="ml-16 text-lg leading-6 font-medium text-gray-900">Expert Instructors</p></dt>
                                            <dd class="mt-2 ml-16 text-base text-gray-500">Learn from industry professionals with years of experience.</dd>
                                        </div>
                                        <div class="relative group">
                                            <dt><div class="absolute flex items-center justify-center h-12 w-12 rounded-md bg-indigo-500 text-white text-2xl group-hover:scale-110 transition-transform">📱</div><p class="ml-16 text-lg leading-6 font-medium text-gray-900">Learn Anywhere</p></dt>
                                            <dd class="mt-2 ml-16 text-base text-gray-500">Access courses from any device, anytime, anywhere.</dd>
                                        </div>
                                        <div class="relative group">
                                            <dt><div class="absolute flex items-center justify-center h-12 w-12 rounded-md bg-indigo-500 text-white text-2xl group-hover:scale-110 transition-transform">🏆</div><p class="ml-16 text-lg leading-6 font-medium text-gray-900">Certifications</p></dt>
                                            <dd class="mt-2 ml-16 text-base text-gray-500">Earn recognized certificates upon completion.</dd>
                                        </div>
                                    </dl>
                                </div>
                            </div>
                        </div>
                    `;
                },
                courses() {
                    // Filter Logic
                    let filteredCourses = app.state.data.courses;
                    if (app.state.courseFilter !== 'All') {
                        filteredCourses = app.state.data.courses.filter(c => c.category === app.state.courseFilter);
                    }

                    const coursesHtml = filteredCourses.map(c => `
                        <div class="flex flex-col rounded-lg shadow-lg overflow-hidden bg-white hover:shadow-xl transition-shadow duration-300 border border-gray-100">
                            <div class="flex-shrink-0 bg-indigo-50 h-40 flex items-center justify-center text-5xl relative">
                                ${c.category === 'Basic' ? '💻' : c.category === 'Finance' ? '📈' : '🚀'}
                                <span class="absolute top-2 right-2 bg-white px-2 py-1 text-xs font-bold rounded shadow text-indigo-600">${c.category}</span>
                            </div>
                            <div class="flex-1 bg-white p-6 flex flex-col justify-between">
                                <div class="flex-1">
                                    <p class="text-sm font-medium text-indigo-600">${c.level}</p>
                                    <div class="block mt-2"><p class="text-xl font-semibold text-gray-900">${c.name}</p><p class="mt-3 text-base text-gray-500">${c.desc}</p></div>
                                </div>
                                <div class="mt-6 flex items-center justify-between">
                                    <p class="text-sm font-medium text-gray-900"> ⏱ ${c.duration} Weeks</p>
                                    <button class="text-indigo-600 hover:text-indigo-900 text-sm font-bold">View Details &rarr;</button>
                                </div>
                            </div>
                        </div>
                    `).join('');

                    const filterClass = (cat) => app.state.courseFilter === cat ? 'active' : 'bg-white text-gray-700 hover:bg-gray-100';

                    return `
                        <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
                            <div class="text-center mb-10">
                                <h2 class="text-3xl font-extrabold text-gray-900 mb-4">Popular Courses</h2>
                                <p class="text-gray-500 max-w-2xl mx-auto">Browse our wide range of courses categorized for your convenience.</p>
                            </div>
                            
                            <!-- Filter Buttons -->
                            <div class="flex justify-center space-x-4 mb-10 flex-wrap gap-y-2">
                                <button onclick="app.setFilter('All')" class="filter-btn px-6 py-2 rounded-full border border-gray-300 font-medium transition ${filterClass('All')}">All Courses</button>
                                <button onclick="app.setFilter('Basic')" class="filter-btn px-6 py-2 rounded-full border border-gray-300 font-medium transition ${filterClass('Basic')}">Basic</button>
                                <button onclick="app.setFilter('Advanced')" class="filter-btn px-6 py-2 rounded-full border border-gray-300 font-medium transition ${filterClass('Advanced')}">Advanced</button>
                                <button onclick="app.setFilter('Finance')" class="filter-btn px-6 py-2 rounded-full border border-gray-300 font-medium transition ${filterClass('Finance')}">Finance</button>
                            </div>

                            <div class="grid gap-6 lg:grid-cols-3 md:grid-cols-2 sm:grid-cols-1">
                                ${coursesHtml}
                            </div>
                            ${filteredCourses.length === 0 ? '<div class="text-center text-gray-500 mt-10">No courses found in this category.</div>' : ''}
                        </div>
                    `;
                },
                adminDashboard() {
                    const totalStudents = app.state.data.students.length;
                    const totalTrainers = app.state.data.trainers.length;
                    const totalCourses = app.state.data.courses.length;

                    const coursesTable = app.state.data.courses.map(c => `
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${c.name}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${c.category}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${c.duration} wks</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500"><span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full bg-blue-100 text-blue-800">${c.level}</span></td>
                            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <button onclick="app.editCourse(${c.id})" class="text-indigo-600 hover:text-indigo-900 mr-2">Edit</button>
                                <button onclick="app.deleteCourse(${c.id})" class="text-red-600 hover:text-red-900">Delete</button>
                            </td>
                        </tr>
                    `).join('') || '<tr><td colspan="5" class="px-6 py-4 text-center text-gray-500">No courses added yet.</td></tr>';

                    const studentsTable = app.state.data.students.map(s => {
                        const course = app.state.data.courses.find(c => c.id == s.courseId);
                        return `
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${s.id}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${s.name}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${s.phone}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${s.email}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${course ? course.name : 'N/A'}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <button onclick="app.editStudent('${s.id}')" class="text-indigo-600 hover:text-indigo-900 mr-2">Edit</button>
                                <button onclick="app.deleteStudent('${s.id}')" class="text-red-600 hover:text-red-900">Remove</button>
                            </td>
                        </tr>`;
                    }).join('') || '<tr><td colspan="6" class="px-6 py-4 text-center text-gray-500">No students added yet.</td></tr>';

                    const trainersTable = app.state.data.trainers.map(t => {
                        const course = app.state.data.courses.find(c => c.id == t.courseId);
                        return `
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${t.id}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${t.name}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${t.email}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${t.spec}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${course ? course.name : 'N/A'}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <button onclick="app.editTrainer('${t.id}')" class="text-indigo-600 hover:text-indigo-900 mr-2">Edit</button>
                                <button onclick="app.deleteTrainer('${t.id}')" class="text-red-600 hover:text-red-900">Remove</button>
                            </td>
                        </tr>`;
                    }).join('') || '<tr><td colspan="6" class="px-6 py-4 text-center text-gray-500">No trainers added yet.</td></tr>';

                    return `
                        <div class="min-h-screen bg-gray-100 flex">
                            <aside class="w-64 bg-white shadow-md hidden md:block">
                                <div class="p-6"><h2 class="text-xl font-bold text-indigo-600">⚙️ Admin Panel</h2></div>
                                <nav class="mt-6">
                                    <a href="#" class="flex items-center px-6 py-3 bg-indigo-50 text-indigo-700 border-r-4 border-indigo-700"><span class="mr-3">📊</span> Dashboard</a>
                                    <a href="#courses-section" class="flex items-center px-6 py-3 text-gray-600 hover:bg-gray-50 hover:text-gray-900"><span class="mr-3">📚</span> Courses</a>
                                    <a href="#students-section" class="flex items-center px-6 py-3 text-gray-600 hover:bg-gray-50 hover:text-gray-900"><span class="mr-3">👥</span> Students</a>
                                    <a href="#trainers-section" class="flex items-center px-6 py-3 text-gray-600 hover:bg-gray-50 hover:text-gray-900"><span class="mr-3">👨‍🏫</span> Trainers</a>
                                </nav>
                            </aside>
                            <div class="flex-1 p-8 overflow-y-auto">
                                <h1 class="text-2xl font-bold text-gray-800 mb-6">Dashboard Overview</h1>
                                <div class="grid grid-cols-1 md:grid-cols-3 gap-6 mb-8">
                                    <div class="bg-white p-6 rounded-lg shadow-sm border-l-4 border-blue-500"><div class="flex items-center"><div class="p-3 rounded-full bg-blue-100 text-blue-500 mr-4 text-2xl">👥</div><div><p class="text-gray-500 text-sm">Total Students</p><p class="text-2xl font-bold text-gray-800">${totalStudents}</p></div></div></div>
                                    <div class="bg-white p-6 rounded-lg shadow-sm border-l-4 border-green-500"><div class="flex items-center"><div class="p-3 rounded-full bg-green-100 text-green-500 mr-4 text-2xl">👨‍🏫</div><div><p class="text-gray-500 text-sm">Total Trainers</p><p class="text-2xl font-bold text-gray-800">${totalTrainers}</p></div></div></div>
                                    <div class="bg-white p-6 rounded-lg shadow-sm border-l-4 border-purple-500"><div class="flex items-center"><div class="p-3 rounded-full bg-purple-100 text-purple-500 mr-4 text-2xl">📚</div><div><p class="text-gray-500 text-sm">Total Courses</p><p class="text-2xl font-bold text-gray-800">${totalCourses}</p></div></div></div>
                                </div>
                                <div id="courses-section" class="bg-white shadow rounded-lg mb-8">
                                    <div class="px-6 py-4 border-b border-gray-200 flex justify-between items-center"><h3 class="text-lg font-medium text-gray-900">Manage Courses</h3><button onclick="app.openCourseModal()" class="bg-indigo-600 text-white px-4 py-2 rounded text-sm hover:bg-indigo-700">+ Add Course</button></div>
                                    <div class="overflow-x-auto"><table class="min-w-full divide-y divide-gray-200"><thead class="bg-gray-50"><tr><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course Name</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Category</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Dur</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Level</th><th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead><tbody class="bg-white divide-y divide-gray-200">${coursesTable}</tbody></table></div>
                                </div>
                                <div id="students-section" class="bg-white shadow rounded-lg mb-8">
                                    <div class="px-6 py-4 border-b border-gray-200 flex justify-between items-center"><h3 class="text-lg font-medium text-gray-900">Manage Students</h3><button onclick="app.openStudentModal()" class="bg-purple-600 text-white px-4 py-2 rounded text-sm hover:bg-purple-700">+ Add Student</button></div>
                                    <div class="overflow-x-auto"><table class="min-w-full divide-y divide-gray-200"><thead class="bg-gray-50"><tr><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Phone</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course</th><th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead><tbody class="bg-white divide-y divide-gray-200">${studentsTable}</tbody></table></div>
                                </div>
                                <div id="trainers-section" class="bg-white shadow rounded-lg">
                                    <div class="px-6 py-4 border-b border-gray-200 flex justify-between items-center"><h3 class="text-lg font-medium text-gray-900">Manage Trainers</h3><button onclick="app.openTrainerModal()" class="bg-green-600 text-white px-4 py-2 rounded text-sm hover:bg-green-700">+ Add Trainer</button></div>
                                    <div class="overflow-x-auto"><table class="min-w-full divide-y divide-gray-200"><thead class="bg-gray-50"><tr><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">ID</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Name</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Email</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Spec</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Course</th><th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Actions</th></tr></thead><tbody class="bg-white divide-y divide-gray-200">${trainersTable}</tbody></table></div>
                                </div>
                            </div>
                        </div>
                    `;
                },
                trainerDashboard() {
                    const trainer = app.state.currentUser.data;
                    const myCourse = app.state.data.courses.find(c => c.id == trainer.courseId);
                    const myStudents = app.state.data.students.filter(s => s.courseId == trainer.courseId);
                    const today = new Date().toISOString().split('T')[0];
                    
                    // Filter videos for this trainer from the global video list
                    const myVideos = app.state.videos.filter(v => v.trainerId === trainer.id);

                    // Attendance Logic
                    const todayAttendance = app.state.data.attendance.filter(a => a.date === today && myStudents.some(s => s.id === a.studentId));
                    const markedStudentIds = todayAttendance.map(a => a.studentId);
                    const unmarkedStudents = myStudents.filter(s => !markedStudentIds.includes(s.id));

                    const attendanceRows = unmarkedStudents.map(s => `
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">${s.id}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${s.name}</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${s.phone}</td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <select id="status-${s.id}" class="border rounded p-1 text-sm bg-white">
                                    <option value="Present">Present</option>
                                    <option value="Absent">Absent</option>
                                    <option value="Late">Late</option>
                                </select>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-right text-sm font-medium">
                                <button onclick="app.markAttendance('${s.id}', '${today}')" class="bg-indigo-600 text-white px-3 py-1 rounded hover:bg-indigo-700 flex items-center justify-end ml-auto gap-1">
                                    <span>Mark & Notify</span>
                                    <svg xmlns="http://www.w3.org/2000/svg" class="h-4 w-4" fill="currentColor" viewBox="0 0 24 24"><path d="M.057 24l1.687-6.163c-1.041-1.804-1.588-3.849-1.587-5.946.003-6.556 5.338-11.891 11.893-11.891 3.181.001 6.167 1.24 8.413 3.488 2.245 2.248 3.481 5.236 3.48 8.414-.003 6.557-5.338 11.892-11.893 11.892-1.99-.001-3.951-.5-5.688-1.448l-6.305 1.654zm6.597-3.807c1.676.995 3.276 1.591 5.392 1.592 5.448 0 9.886-4.434 9.889-9.885.002-5.462-4.415-9.89-9.881-9.892-5.452 0-9.887 4.434-9.889 9.884-.001 2.225.651 3.891 1.746 5.634l-.999 3.648 3.742-.981zm11.387-5.464c-.074-.124-.272-.198-.57-.347-.297-.149-1.758-.868-2.031-.967-.272-.099-.47-.149-.669.149-.198.297-.768.967-.941 1.165-.173.198-.347.223-.644.074-.297-.149-1.255-.462-2.39-1.475-.883-.788-1.48-1.761-1.653-2.059-.173-.297-.018-.458.13-.606.134-.133.297-.347.446-.521.151-.172.2-.296.3-.495.099-.198.05-.372-.025-.521-.075-.148-.669-1.611-.916-2.206-.242-.579-.487-.501-.669-.51l-.57-.01c-.198 0-.52.074-.792.372s-1.04 1.016-1.04 2.479 1.065 2.876 1.213 3.074c.149.198 2.095 3.2 5.076 4.487.709.306 1.263.489 1.694.626.712.226 1.36.194 1.872.118.571-.085 1.758-.719 2.006-1.413.248-.695.248-1.29.173-1.414z"/></svg>
                                </button>
                            </td>
                        </tr>
                    `).join('') || '<tr><td colspan="5" class="px-6 py-4 text-center text-gray-500">All students marked for today!</td></tr>';

                    // Video List for Trainer
                    const videoList = myVideos.map(v => `
                        <div class="flex items-center justify-between p-4 border rounded-lg bg-gray-50">
                            <div>
                                <p class="font-bold text-gray-800">${v.title}</p>
                                <p class="text-xs text-gray-500">${new Date(v.date).toLocaleDateString()}</p>
                            </div>
                            <button onclick="app.deleteVideo('${v.id}')" class="text-red-500 hover:text-red-700 text-sm">Delete</button>
                        </div>
                    `).join('') || '<p class="text-gray-500 text-sm italic">No videos uploaded yet.</p>';

                    return `
                        <div class="min-h-screen bg-gray-100 flex">
                             <aside class="w-64 bg-white shadow-md hidden md:block">
                                <div class="p-6"><h2 class="text-xl font-bold text-green-600">👨‍🏫 Trainer Portal</h2></div>
                                <nav class="mt-6">
                                    <a href="#" class="flex items-center px-6 py-3 bg-green-50 text-green-700 border-r-4 border-green-700"><span class="mr-3">📊</span> Dashboard</a>
                                    <a href="#" class="flex items-center px-6 py-3 text-gray-600 hover:bg-gray-50 hover:text-gray-900"><span class="mr-3">📹</span> Upload Session</a>
                                </nav>
                            </aside>
                            <div class="flex-1 p-8">
                                <h1 class="text-2xl font-bold text-gray-800 mb-6">Welcome, ${trainer.name}!</h1>
                                
                                <!-- Upload Section -->
                                <div class="bg-white shadow rounded-lg mb-8 p-6 border-l-4 border-green-500">
                                    <h3 class="text-lg font-bold text-gray-800 mb-4">📤 Upload Recorded Session (Large Files Supported)</h3>
                                    <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                                        <input type="text" id="video-title" placeholder="Session Title (e.g., Intro to React)" class="border p-2 rounded w-full">
                                        <input type="file" id="video-file" accept="video/*" class="border p-2 rounded w-full bg-gray-50">
                                    </div>
                                    <div id="upload-progress-container" class="hidden mt-2">
                                        <div class="w-full bg-gray-200 rounded-full h-2.5">
                                            <div id="upload-progress-bar" class="bg-green-600 h-2.5 rounded-full" style="width: 0%"></div>
                                        </div>
                                        <p class="text-xs text-gray-500 mt-1">Uploading... Please wait.</p>
                                    </div>
                                    <button onclick="app.uploadVideo()" class="mt-4 bg-green-600 text-white px-6 py-2 rounded hover:bg-green-700 flex items-center gap-2">
                                        <span>Upload to Server</span>
                                        <svg xmlns="http://www.w3.org/2000/svg" class="h-5 w-5" viewBox="0 0 20 20" fill="currentColor"><path fill-rule="evenodd" d="M3 17a1 1 0 011-1h12a1 1 0 110 2H4a1 1 0 01-1-1zM6.293 6.707a1 1 0 010-1.414l3-3a1 1 0 011.414 0l3 3a1 1 0 01-1.414 1.414L11 5.414V13a1 1 0 11-2 0V5.414L7.707 6.707a1 1 0 01-1.414 0z" clip-rule="evenodd" /></svg>
                                    </button>
                                    <p class="text-xs text-gray-500 mt-2">* Note: Videos are currently stored in your browser's local database (IndexedDB) for demo purposes. They will not be uploaded to GitHub. (Firebase Storage integration coming soon).</p>
                                </div>

                                <div class="grid grid-cols-1 md:grid-cols-2 gap-8">
                                    <!-- Attendance Section -->
                                    <div class="bg-white shadow rounded-lg">
                                        <div class="px-6 py-4 border-b border-gray-200 flex justify-between items-center">
                                            <h3 class="text-lg font-medium text-gray-900">Mark Attendance (${today})</h3>
                                        </div>
                                        <div class="overflow-x-auto">
                                            <table class="min-w-full divide-y divide-gray-200">
                                                <thead class="bg-gray-50">
                                                    <tr>
                                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Student</th>
                                                        <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th>
                                                        <th class="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase">Action</th>
                                                    </tr>
                                                </thead>
                                                <tbody class="bg-white divide-y divide-gray-200">${attendanceRows}</tbody>
                                            </table>
                                        </div>
                                    </div>

                                    <!-- Uploaded Videos List -->
                                    <div class="bg-white shadow rounded-lg">
                                        <div class="px-6 py-4 border-b border-gray-200">
                                            <h3 class="text-lg font-medium text-gray-900">My Uploaded Sessions</h3>
                                        </div>
                                        <div class="p-6 space-y-3">
                                            ${videoList}
                                        </div>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                },
                studentDashboard() {
                    const student = app.state.currentUser.data;
                    const myCourse = app.state.data.courses.find(c => c.id == student.courseId);
                    const myAttendance = app.state.data.attendance.filter(a => a.studentId === student.id);
                    
                    // Filter videos for the student's course
                    const courseVideos = app.state.videos.filter(v => v.courseId == student.courseId);

                    const presentCount = myAttendance.filter(a => a.status === 'Present').length;
                    const lateCount = myAttendance.filter(a => a.status === 'Late').length;
                    const absentCount = myAttendance.filter(a => a.status === 'Absent').length;
                    const totalDays = myAttendance.length;
                    const percentage = totalDays > 0 ? Math.round(((presentCount + (lateCount * 0.5)) / totalDays) * 100) : 0;

                    const videoCards = courseVideos.map(v => `
                        <div class="bg-white rounded-lg shadow overflow-hidden hover:shadow-lg transition">
                            <div class="aspect-w-16 aspect-h-9 bg-black h-48 flex items-center justify-center">
                                <video controls class="w-full h-full object-contain">
                                    <source src="${v.videoUrl}" type="video/mp4">
                                    Your browser does not support the video tag.
                                </video>
                            </div>
                            <div class="p-4">
                                <h4 class="font-bold text-gray-800 truncate">${v.title}</h4>
                                <p class="text-xs text-gray-500 mt-1">Uploaded: ${new Date(v.date).toLocaleDateString()}</p>
                                <p class="text-xs text-green-600 mt-1">By: ${v.trainerName}</p>
                            </div>
                        </div>
                    `).join('') || '<div class="col-span-2 text-center py-8 text-gray-500 bg-white rounded-lg">No recorded sessions available for your course yet.</div>';
                    
                    return `
                        <div class="min-h-screen bg-gray-100 flex">
                             <aside class="w-64 bg-white shadow-md hidden md:block">
                                <div class="p-6"><h2 class="text-xl font-bold text-purple-600">👨‍🎓 Student Portal</h2></div>
                                <nav class="mt-6">
                                    <a href="#" class="flex items-center px-6 py-3 bg-purple-50 text-purple-700 border-r-4 border-purple-700"><span class="mr-3">📊</span> Dashboard</a>
                                    <a href="#" class="flex items-center px-6 py-3 text-gray-600 hover:bg-gray-50 hover:text-gray-900"><span class="mr-3">📹</span> Recorded Sessions</a>
                                </nav>
                            </aside>
                            <div class="flex-1 p-8">
                                <h1 class="text-2xl font-bold text-gray-800 mb-6">Welcome, ${student.name}!</h1>
                                
                                <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
                                    <div class="bg-white p-6 rounded-lg shadow-sm border-l-4 border-indigo-500"><p class="text-gray-500 text-sm">Attendance %</p><p class="text-2xl font-bold text-gray-800">${percentage}%</p></div>
                                    <div class="bg-white p-6 rounded-lg shadow-sm border-l-4 border-green-500"><p class="text-gray-500 text-sm">Present</p><p class="text-2xl font-bold text-gray-800">${presentCount}</p></div>
                                    <div class="bg-white p-6 rounded-lg shadow-sm border-l-4 border-yellow-500"><p class="text-gray-500 text-sm">Late</p><p class="text-2xl font-bold text-gray-800">${lateCount}</p></div>
                                    <div class="bg-white p-6 rounded-lg shadow-sm border-l-4 border-red-500"><p class="text-gray-500 text-sm">Absent</p><p class="text-2xl font-bold text-gray-800">${absentCount}</p></div>
                                </div>

                                <div class="mb-8">
                                    <h2 class="text-xl font-bold text-gray-800 mb-4">📹 Recorded Sessions (${myCourse ? myCourse.name : 'General'})</h2>
                                    <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
                                        ${videoCards}
                                    </div>
                                </div>

                                <div class="bg-white shadow rounded-lg">
                                    <div class="px-6 py-4 border-b border-gray-200"><h3 class="text-lg font-medium text-gray-900">Attendance History</h3></div>
                                    <div class="overflow-x-auto">
                                        <table class="min-w-full divide-y divide-gray-200">
                                            <thead class="bg-gray-50"><tr><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Date</th><th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase">Status</th></tr></thead>
                                            <tbody class="bg-white divide-y divide-gray-200">
                                                ${myAttendance.map(a => `
                                                    <tr>
                                                        <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-500">${a.date}</td>
                                                        <td class="px-6 py-4 whitespace-nowrap"><span class="px-2 inline-flex text-xs leading-5 font-semibold rounded-full border ${a.status === 'Present' ? 'status-present' : a.status === 'Absent' ? 'status-absent' : 'status-late'}">${a.status}</span></td>
                                                    </tr>
                                                `).join('') || '<tr><td colspan="2" class="px-6 py-4 text-center text-gray-500">No records yet.</td></tr>'}
                                            </tbody>
                                        </table>
                                    </div>
                                </div>
                            </div>
                        </div>
                    `;
                }
            },

            // --- Authentication Logic ---
            openLoginModal() { document.getElementById('login-modal').classList.remove('hidden'); this.switchLoginTab('admin'); },
            closeLoginModal() { document.getElementById('login-modal').classList.add('hidden'); },
            switchLoginTab(role) {
                ['admin', 'trainer', 'student'].forEach(r => {
                    document.getElementById(`form-${r}`).classList.add('hidden');
                    const tab = document.getElementById(`tab-${r}`);
                    tab.classList.remove('border-b-2', 'border-indigo-600', 'text-indigo-600', 'bg-indigo-50');
                    tab.classList.add('text-gray-500');
                });
                document.getElementById(`form-${role}`).classList.remove('hidden');
                const activeTab = document.getElementById(`tab-${role}`);
                activeTab.classList.remove('text-gray-500');
                activeTab.classList.add('border-b-2', 'border-indigo-600', 'text-indigo-600', 'bg-indigo-50');
            },
            handleLogin(role) {
                let idInput, passInput, success = false, userData = null;
                
                if (role === 'admin') {
                    idInput = document.getElementById('admin-user').value.trim();
                    passInput = document.getElementById('admin-pass').value.trim();
                    if (idInput.toLowerCase() === 'admin' && passInput === 'admin123') { 
                        success = true; 
                        userData = { id: 'admin', name: 'Administrator', role: 'admin' }; 
                    }
                } else if (role === 'trainer') {
                    idInput = document.getElementById('trainer-user').value.trim();
                    passInput = document.getElementById('trainer-pass').value.trim();
                    const trainer = this.state.data.trainers.find(t => t.id.toLowerCase() === idInput.toLowerCase() && t.password === passInput);
                    if (trainer) { success = true; userData = { ...trainer, role: 'trainer' }; }
                } else if (role === 'student') {
                    idInput = document.getElementById('student-user').value.trim();
                    passInput = document.getElementById('student-pass').value.trim();
                    const student = this.state.data.students.find(s => s.id.toLowerCase() === idInput.toLowerCase() && s.password === passInput);
                    if (student) { success = true; userData = { ...student, role: 'student' }; }
                }

                if (success) {
                    this.state.currentUser = { role: role, data: userData };
                    this.closeLoginModal();
                    document.querySelectorAll('#login-modal input').forEach(i => i.value = '');
                    if (role === 'admin') this.navigate('admin-dashboard');
                    else if (role === 'trainer') this.navigate('trainer-dashboard');
                    else if (role === 'student') this.navigate('student-dashboard');
                } else { 
                    alert('Invalid Credentials! Please check:\n1. No extra spaces\n2. Correct Case (try lowercase)\n3. Correct Password'); 
                }
            },
            logout() { this.state.currentUser = null; this.navigate('home'); },

            // --- CRUD Operations ---
            openModal(id) { document.getElementById(id).classList.remove('hidden'); },
            closeModal(id) { document.getElementById(id).classList.add('hidden'); },

            // Course Logic
            openCourseModal(courseId = null) {
                const title = document.getElementById('course-modal-title');
                const idInput = document.getElementById('edit-course-id');
                const nameInput = document.getElementById('course-name');
                const descInput = document.getElementById('course-desc');
                const durInput = document.getElementById('course-duration');
                const catInput = document.getElementById('course-category');
                const levelInput = document.getElementById('course-level');
                
                if (courseId) {
                    const course = this.state.data.courses.find(c => c.id === courseId);
                    title.textContent = "Edit Course";
                    idInput.value = course.id; 
                    nameInput.value = course.name; 
                    descInput.value = course.desc; 
                    durInput.value = course.duration; 
                    catInput.value = course.category || 'Basic';
                    levelInput.value = course.level;
                } else {
                    title.textContent = "Add New Course";
                    idInput.value = ""; nameInput.value = ""; descInput.value = ""; durInput.value = ""; 
                    catInput.value = "Basic"; levelInput.value = "Beginner";
                }
                this.openModal('course-modal');
            },
            saveCourse() {
                const id = document.getElementById('edit-course-id').value;
                const name = document.getElementById('course-name').value;
                const desc = document.getElementById('course-desc').value;
                const duration = document.getElementById('course-duration').value;
                const category = document.getElementById('course-category').value;
                const level = document.getElementById('course-level').value;
                
                if(name && desc && duration) {
                    if (id) {
                        const index = this.state.data.courses.findIndex(c => c.id == id);
                        if (index !== -1) this.state.data.courses[index] = { ...this.state.data.courses[index], name, desc, duration, category, level };
                    } else {
                        const newId = this.state.data.courses.length > 0 ? Math.max(...this.state.data.courses.map(c => c.id)) + 1 : 1;
                        this.state.data.courses.push({ id: newId, name, desc, duration, category, level });
                    }
                    this.saveTextData(); // Save to LocalStorage
                    this.closeModal('course-modal'); this.render();
                } else { alert("Please fill all fields"); }
            },
            editCourse(id) { this.openCourseModal(id); },
            deleteCourse(id) { if(confirm('Are you sure?')) { this.state.data.courses = this.state.data.courses.filter(c => c.id !== id); this.saveTextData(); this.render(); } },

            // Student Logic
            openStudentModal(studentId = null) {
                const title = document.getElementById('student-modal-title');
                const origIdInput = document.getElementById('edit-student-original-id');
                const idInput = document.getElementById('student-id');
                const nameInput = document.getElementById('student-name');
                const emailInput = document.getElementById('student-email');
                const phoneInput = document.getElementById('student-phone');
                const courseSelect = document.getElementById('student-course');
                courseSelect.innerHTML = '<option value="">Select a course</option>' + this.state.data.courses.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
                if (studentId) {
                    const student = this.state.data.students.find(s => s.id === studentId);
                    title.textContent = "Edit Student";
                    origIdInput.value = student.id; idInput.value = student.id; nameInput.value = student.name; emailInput.value = student.email; phoneInput.value = student.phone; courseSelect.value = student.courseId;
                    idInput.disabled = true; idInput.classList.add('bg-gray-100');
                } else {
                    title.textContent = "Add New Student";
                    origIdInput.value = ""; idInput.value = ""; nameInput.value = ""; emailInput.value = ""; phoneInput.value = ""; courseSelect.value = "";
                    idInput.disabled = false; idInput.classList.remove('bg-gray-100');
                }
                this.openModal('student-modal');
            },
            saveStudent() {
                const origId = document.getElementById('edit-student-original-id').value;
                const id = document.getElementById('student-id').value;
                const name = document.getElementById('student-name').value;
                const email = document.getElementById('student-email').value;
                const phone = document.getElementById('student-phone').value;
                const courseId = document.getElementById('student-course').value;
                if(id && name && courseId) {
                    if (origId) {
                        const index = this.state.data.students.findIndex(s => s.id === origId);
                        if (index !== -1) this.state.data.students[index] = { ...this.state.data.students[index], name, email, phone, courseId: parseInt(courseId) };
                    } else {
                        if(this.state.data.students.some(s => s.id === id)) { alert("Student ID already exists!"); return; }
                        this.state.data.students.push({ id, name, email, phone, courseId: parseInt(courseId), password: "student123" });
                    }
                    this.saveTextData();
                    this.closeModal('student-modal'); this.render();
                } else { alert("Please fill required fields"); }
            },
            editStudent(id) { this.openStudentModal(id); },
            deleteStudent(id) { if(confirm('Remove this student?')) { this.state.data.students = this.state.data.students.filter(s => s.id !== id); this.saveTextData(); this.render(); } },

            // Trainer Logic
            openTrainerModal(trainerId = null) {
                const title = document.getElementById('trainer-modal-title');
                const origIdInput = document.getElementById('edit-trainer-original-id');
                const idInput = document.getElementById('trainer-id');
                const nameInput = document.getElementById('trainer-name');
                const emailInput = document.getElementById('trainer-email');
                const specInput = document.getElementById('trainer-spec');
                const courseSelect = document.getElementById('trainer-course');
                courseSelect.innerHTML = '<option value="">Select a course</option>' + this.state.data.courses.map(c => `<option value="${c.id}">${c.name}</option>`).join('');
                if (trainerId) {
                    const trainer = this.state.data.trainers.find(t => t.id === trainerId);
                    title.textContent = "Edit Trainer";
                    origIdInput.value = trainer.id; idInput.value = trainer.id; nameInput.value = trainer.name; emailInput.value = trainer.email; specInput.value = trainer.spec; courseSelect.value = trainer.courseId;
                    idInput.disabled = true; idInput.classList.add('bg-gray-100');
                } else {
                    title.textContent = "Add New Trainer";
                    origIdInput.value = ""; idInput.value = ""; nameInput.value = ""; emailInput.value = ""; specInput.value = ""; courseSelect.value = "";
                    idInput.disabled = false; idInput.classList.remove('bg-gray-100');
                }
                this.openModal('trainer-modal');
            },
            saveTrainer() {
                const origId = document.getElementById('edit-trainer-original-id').value;
                const id = document.getElementById('trainer-id').value;
                const name = document.getElementById('trainer-name').value;
                const email = document.getElementById('trainer-email').value;
                const spec = document.getElementById('trainer-spec').value;
                const courseId = document.getElementById('trainer-course').value;
                if(id && name && courseId) {
                    if (origId) {
                        const index = this.state.data.trainers.findIndex(t => t.id === origId);
                        if (index !== -1) this.state.data.trainers[index] = { ...this.state.data.trainers[index], name, email, spec, courseId: parseInt(courseId) };
                    } else {
                        if(this.state.data.trainers.some(t => t.id === id)) { alert("Trainer ID already exists!"); return; }
                        this.state.data.trainers.push({ id, name, email, spec, courseId: parseInt(courseId), password: "trainer123" });
                    }
                    this.saveTextData();
                    this.closeModal('trainer-modal'); this.render();
                } else { alert("Please fill required fields"); }
            },
            editTrainer(id) { this.openTrainerModal(id); },
            deleteTrainer(id) { if(confirm('Remove this trainer?')) { this.state.data.trainers = this.state.data.trainers.filter(t => t.id !== id); this.saveTextData(); this.render(); } },

            // --- Attendance Logic ---
            markAttendance(studentId, date) {
                const statusSelect = document.getElementById(`status-${studentId}`);
                const status = statusSelect.value;
                const student = this.state.data.students.find(s => s.id === studentId);
                
                this.state.data.attendance.push({ date: date, studentId: studentId, status: status });
                this.saveTextData();

                let message = "";
                if (status === 'Present') message = `Hello ${student.name}, you have been marked PRESENT for today's class.`;
                else if (status === 'Absent') message = `Hello ${student.name}, you have been marked ABSENT for today's class. Please contact your trainer.`;
                else message = `Hello ${student.name}, you have been marked LATE for today's class.`;

                const cleanPhone = student.phone.replace(/\D/g,''); 
                const whatsappUrl = `https://wa.me/91${cleanPhone}?text=${encodeURIComponent(message)}`;
                
                alert(`✅ Attendance Marked: ${status}\n\nOpening WhatsApp to send notification...`);
                window.open(whatsappUrl, '_blank');
                this.render();
            },

            // --- Video Upload Logic (IndexedDB) ---
            async uploadVideo() {
                const titleInput = document.getElementById('video-title');
                const fileInput = document.getElementById('video-file');
                const progressContainer = document.getElementById('upload-progress-container');
                const progressBar = document.getElementById('upload-progress-bar');
                
                const trainer = this.state.currentUser.data;
                const course = app.state.data.courses.find(c => c.id == trainer.courseId);

                if (!titleInput.value || !fileInput.files[0]) {
                    alert("Please provide a title and select a video file.");
                    return;
                }

                const file = fileInput.files[0];
                
                // Show Progress
                progressContainer.classList.remove('hidden');
                progressBar.style.width = '10%';

                try {
                    // Create Object URL for immediate playback without storing massive Base64 in memory
                    const videoUrl = URL.createObjectURL(file);

                    const newVideo = {
                        id: Date.now().toString(),
                        title: titleInput.value,
                        date: new Date().toISOString(),
                        trainerId: trainer.id,
                        trainerName: trainer.name,
                        courseId: trainer.courseId,
                        courseName: course ? course.name : 'Unknown Course',
                        fileName: file.name,
                        videoUrl: videoUrl // Store the Blob URL
                    };

                    // Simulate progress for UX
                    progressBar.style.width = '50%';
                    
                    // Save to IndexedDB
                    await dbService.addVideo(newVideo);
                    
                    progressBar.style.width = '100%';
                    
                    // Update local state
                    this.state.videos.push(newVideo);
                    
                    setTimeout(() => {
                        alert("Video uploaded successfully to Server PC (IndexedDB)!");
                        progressContainer.classList.add('hidden');
                        progressBar.style.width = '0%';
                        this.render();
                    }, 500);

                } catch (e) {
                    console.error(e);
                    alert("Error uploading video. See console for details.");
                    progressContainer.classList.add('hidden');
                }
            },

            async deleteVideo(videoId) {
                if(confirm("Delete this video?")) {
                    await dbService.deleteVideo(videoId);
                    this.state.videos = this.state.videos.filter(v => v.id !== videoId);
                    this.render();
                }
            }
        };

        document.addEventListener('DOMContentLoaded', () => { app.init(); });