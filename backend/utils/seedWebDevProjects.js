/**
 * Idempotent seed for the nine additional Web Development projects.
 *
 * Safety rules:
 *  - Inserts only. Existing rows are never updated or deleted.
 *  - Skips any code/slug that already exists, so the script can be re-run.
 *  - Assigns the authoritative domain slug explicitly (`web-development`, id 4).
 *  - Resolves generated card images at runtime, so an image format change can
 *    never leave a broken `/uploads/images/...` link behind.
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const { UPLOAD_ROOT } = require('../config/uploads');
const IMAGES_DIR = path.join(UPLOAD_ROOT, 'images');

const findCardImage = (key) => {
  const match = fs.readdirSync(IMAGES_DIR).find(
    (name) => name.startsWith(`card_image-webdev-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'WEB01',
    slug: 'online-doctor-appointment-hospital-management-web01',
    title: 'Online Doctor Appointment & Hospital Management System',
    technology: 'PHP 8 / MySQL / JavaScript / Bootstrap',
    short: 'A complete hospital portal for patient registration, doctor directories, appointment booking, prescriptions and medical history with role-based administration.',
    abstract: `Hospitals and multi-speciality clinics struggle to coordinate patient flow when appointments, prescriptions and medical histories are kept in separate paper registers or disconnected spreadsheets. This web-based hospital management platform brings the entire workflow into one secure browser application. Patients can register, search doctors by specialisation, view available slots, book appointments and revisit their complete medical history and prescriptions. Doctors can review their schedules, manage appointments and maintain patient records, while administrators control doctors, departments, schedules and hospital-wide operations. Role-based access control ensures that each user sees only the information relevant to their responsibility, and appointment reports give management a clear view of daily patient load and department performance.`,
    introduction: `Healthcare administration depends on accurate, timely information. When a patient calls to book an appointment, the receptionist must know which doctor is available, whether the patient has an existing record and which department the consultation belongs to. This project implements a responsive hospital portal that unites those tasks in a single PHP and MySQL application. It is designed as a final-year web development project that demonstrates authentication, role separation, relational data modelling, appointment scheduling and reporting in a realistic healthcare setting.`,
    problem: `Manual appointment books cause double bookings, lost prescription details and long waiting times. Patient histories are scattered across files, so a doctor may not see earlier consultations or current medication. Administrators have no quick way to monitor doctor availability, department workload or appointment volume, and patients have no self-service route to check their own records. A centralised, role-aware web system is needed to remove these gaps.`,
    existing: `Clinics typically use paper registers or basic spreadsheet files. Appointments are written by hand, prescriptions are photocopied and medical history is retrieved by searching physical folders. There is no automated conflict check, no patient self-service and no consolidated dashboard. Data is difficult to back up, easy to misplace and inaccessible outside the reception desk.`,
    proposed: `The proposed system is a three-role web application built with PHP 8, MySQL, JavaScript and Bootstrap. Patients register and log in to search doctors, reserve slots and view their history and prescriptions. Doctors receive a personalised appointment queue and can update consultation status and records. Administrators manage doctors, departments, schedules and reports. A shared appointments table with date-and-slot validation prevents double booking, while foreign keys link patients, doctors and prescriptions into one coherent medical record.`,
    features: [
      'Patient registration and login',
      'Doctor profiles and specialization',
      'Online appointment booking',
      'Appointment status management',
      'Patient medical history',
      'Prescription management',
      'Admin dashboard',
      'Appointment reports'
    ],
    modules: [
      'Patient Registration & Authentication',
      'Doctor Directory & Specialisation Profiles',
      'Appointment Booking & Slot Validation',
      'Appointment Status & Queue Management',
      'Patient Medical History Records',
      'Prescription Creation & Viewing',
      'Admin Dashboard for Doctors, Departments & Schedules',
      'Appointment & Department Reports'
    ],
    software: 'XAMPP / WAMP (Apache, PHP 8, MySQL 8), Bootstrap 5, JavaScript, HTML5/CSS3, VS Code, Google Chrome',
    hardware: 'Any PC or laptop with 4 GB RAM; local XAMPP installation or shared PHP hosting with MySQL support',
    image: 'doctor-appointment',
    featured: 0,
    price: 2299,
    original: 3599
  },
  {
    code: 'WEB02',
    slug: 'ai-resume-analyzer-job-recommendation-web02',
    title: 'AI-Powered Resume Analyzer & Job Recommendation Portal',
    technology: 'React / Node.js / Python / MySQL',
    short: 'An intelligent recruitment portal that parses resumes, extracts skills, scores candidate profiles and recommends relevant job opportunities.',
    abstract: `Recruitment platforms receive thousands of resumes whose quality and relevance are difficult to judge manually. This project presents a smart web portal that analyses an uploaded resume, extracts technical and soft skills, evaluates overall profile strength and recommends suitable job openings from a MySQL-backed job catalogue. A React client handles resume upload, interactive skill visualisation and role-specific dashboards, while a Node.js API coordinates storage and a Python service performs text extraction and skill matching. Candidates receive a transparent score with improvement suggestions and a ranked list of matching jobs; recruiters receive a searchable applicant dashboard with skill filters and compatibility indicators. The system reduces manual screening effort and makes matching decisions explainable to both sides.`,
    introduction: `A resume contains a dense mixture of education, experience, projects and skills. Recruiters often scan it in seconds, and applicants rarely know why their profile was rejected. This project applies practical natural-language processing to convert resume text into structured skill data, then uses that data to compute a compatibility score against job descriptions. The result is delivered through a modern full-stack interface with separate applicant and recruiter views.`,
    problem: `Manual resume screening is slow, inconsistent and biased toward familiar keywords. Applicants cannot tell which skills are missing for a target role, and recruiters cannot easily rank large applicant pools. Existing job portals mostly offer keyword search rather than genuine qualification-based recommendations, so relevant candidates are frequently overlooked.`,
    existing: `Conventional portals store resumes as files and allow recruiters to search by typed keywords. There is no structured skill extraction, no profile scoring and no explanation of why a candidate matches a posting. Screening is performed by opening each file individually, which does not scale and produces inconsistent shortlists.`,
    proposed: `The proposed portal uses a React single-page application connected to an Express/Node.js API and MySQL. Uploaded resumes are stored securely and passed to a Python text-processing module that normalises text and extracts skills against a curated taxonomy. A scoring engine compares extracted skills, experience indicators and education with each job's requirements, producing a percentage match and suggested improvements. Applicants see their score, skill tags and recommended jobs; recruiters see ranked applicants and can post or manage openings.`,
    features: [
      'User registration and login',
      'Resume upload and parsing',
      'Skills extraction',
      'Resume scoring',
      'Job listings',
      'Job matching and recommendations',
      'Applicant dashboard',
      'Recruiter dashboard'
    ],
    modules: [
      'Authentication & Role-Based Routing',
      'Resume Upload, Storage & Text Extraction',
      'Skill Extraction & Normalisation Service',
      'Resume Scoring & Improvement Suggestions',
      'Job Catalogue & Recruiter Posting',
      'Matching & Recommendation Engine',
      'Applicant Dashboard',
      'Recruiter Dashboard with Applicant Ranking'
    ],
    software: 'Node.js 18+, Express, React 18 with Vite, Python 3.10+, spaCy/NLTK for text processing, MySQL 8, Postman, VS Code',
    hardware: 'PC with 8 GB RAM, broadband internet for dependency installation; deployable on a small cloud VM or local development server',
    image: 'resume-analyzer',
    featured: 1,
    price: 2399,
    original: 3699
  },
  {
    code: 'WEB03',
    slug: 'ecommerce-smart-product-recommendations-web03',
    title: 'E-Commerce Platform with Smart Product Recommendations',
    technology: 'PHP / MySQL / JavaScript / Bootstrap',
    short: 'A full-featured online store with catalogue search, cart, wishlist, orders and personalised product suggestions based on browsing and purchase patterns.',
    abstract: `Modern online stores must do more than display a product list; they need to help customers discover relevant items and guide them through checkout. This project implements a complete e-commerce website in PHP and MySQL with customer accounts, a searchable product catalogue, category filters, a shopping cart, a wishlist, order placement and payment-status tracking. A recommendation engine observes product views, cart additions and past orders, then suggests related or frequently-bought-together items on product pages and in the cart. An administrator area provides product, category and order management together with sales reports. The system demonstrates session handling, relational design, recommendation logic and responsive Bootstrap UI in one practical application.`,
    introduction: `E-commerce has become a standard final-year web project because it combines authentication, cataloguing, transactions and reporting. This implementation adds a recommendation layer that uses a customer's own browsing and purchase behaviour, making the store feel personalised without requiring an external service or third-party API.`,
    problem: `Small retailers moving online often deploy a static product gallery with no search, no persistent cart and no understanding of customer behaviour. Shoppers leave without finding related products, orders are tracked manually and administrators must edit files directly to change a product. A unified store with search, recommendations and an admin panel is needed.`,
    existing: `Basic online catalogues list products on static pages. There is no customer login, no wishlist, no order history and no way to measure which products are viewed together. Payment confirmation is handled by email or phone, leaving both customer and seller without a reliable status record.`,
    proposed: `The proposed platform uses PHP sessions and MySQL tables for customers, products, categories, carts, wishlists, orders and order items. Product views and purchases are recorded in behaviour tables; a query-based recommendation module scores co-viewed and co-purchased products and displays the top suggestions. Customers browse, filter, add to cart, place orders and check payment status, while administrators manage the catalogue and view sales reports through a protected dashboard.`,
    features: [
      'Product catalogue',
      'Search and category filters',
      'Shopping cart',
      'Wishlist',
      'Customer registration',
      'Order management',
      'Payment status management',
      'Admin product management',
      'Sales reports'
    ],
    modules: [
      'Customer Registration & Session Management',
      'Product Catalogue & Category Management',
      'Search, Filter & Sorting',
      'Shopping Cart & Wishlist',
      'Order Placement & Order History',
      'Payment Status Workflow',
      'Behaviour Tracking & Recommendation Engine',
      'Admin Product & Category Management',
      'Sales Reporting Dashboard'
    ],
    software: 'XAMPP / WAMP (PHP, MySQL, Apache), Bootstrap 5, JavaScript, HTML5/CSS3, VS Code, phpMyAdmin',
    hardware: 'PC or laptop with 4 GB RAM; local server or PHP-enabled shared hosting',
    image: 'ecommerce-recommendations',
    featured: 0,
    price: 2199,
    original: 3499
  },
  {
    code: 'WEB04',
    slug: 'online-learning-management-system-web04',
    title: 'Online Learning Management System (LMS)',
    technology: 'React / Node.js / MySQL',
    short: 'A complete virtual classroom where instructors publish courses and quizzes, students enrol and submit assignments, and progress and certificates are tracked automatically.',
    abstract: `Online learning platforms need to coordinate course content, enrolment, assessment and progress tracking without overwhelming instructors. This Learning Management System provides separate student and instructor accounts within a responsive React application backed by a Node.js API and MySQL database. Instructors create courses, upload video and document lessons, publish assignments and online quizzes, and monitor learner progress. Students browse and enrol in courses, watch lessons, submit assignments, attempt quizzes and see their completion status. The system automatically calculates progress from completed lessons and assessment scores, issues a certificate when a course is finished and gives administrators a dashboard for users and courses.`,
    introduction: `A learning management system digitises the full teaching lifecycle. This project models that lifecycle explicitly: courses contain lessons and assessments, enrolments connect students to courses, submissions record assignment work and quiz attempts store scores. The React interface presents these relationships as an intuitive learning dashboard rather than raw database tables.`,
    problem: `Institutions that rely on messaging apps and shared drives for course delivery lose track of who has watched which lesson, who submitted an assignment and who passed a quiz. Manual progress sheets are error-prone, certificates are issued by hand and instructors lack a single view of their class. An integrated LMS is required to bring content, assessment and reporting together.`,
    existing: `Course material is commonly distributed as PDFs or links in a group chat. Assignments arrive as attachments in email, grades are kept in spreadsheets and completion is judged informally. There is no enforced enrolment, no structured quiz engine, no automatic progress calculation and no verifiable certificate.`,
    proposed: `The proposed system is a three-tier application. React handles the student and instructor interfaces; Express and Node.js expose REST endpoints for courses, lessons, enrolments, assignments, quizzes and submissions; MySQL stores the relational data. Progress is derived from lesson-completion records and assessment scores. When all required items are complete and the passing threshold is met, the system generates a certificate record that the student can view and download. An admin dashboard manages accounts and course approvals.`,
    features: [
      'Student and instructor accounts',
      'Course creation',
      'Video and document lessons',
      'Course enrolment',
      'Assignments',
      'Online quizzes',
      'Progress tracking',
      'Certificates',
      'Admin dashboard'
    ],
    modules: [
      'User Accounts & Role Management',
      'Course Creation & Publishing',
      'Video & Document Lesson Delivery',
      'Student Enrolment Workflow',
      'Assignment Submission & Instructor Review',
      'Online Quiz Engine & Auto-Grading',
      'Progress Calculation & Analytics',
      'Certificate Generation & Verification',
      'Admin Dashboard for Courses and Users'
    ],
    software: 'Node.js 18+, Express, React 18 with Vite, MySQL 8, JWT authentication, npm, Postman, VS Code',
    hardware: 'PC with 8 GB RAM, stable internet for video lesson hosting; deployable on a local or cloud Node server',
    image: 'lms',
    featured: 1,
    price: 2299,
    original: 3599
  },
  {
    code: 'WEB05',
    slug: 'smart-hostel-room-allocation-web05',
    title: 'Smart Hostel Management & Room Allocation System',
    technology: 'PHP / MySQL / Bootstrap / JavaScript',
    short: 'A centralised hostel application covering student registration, automated room allocation, fee tracking, complaints, visitors and leave requests.',
    abstract: `Managing a student hostel involves far more than assigning a bed. Wardens must track room availability, collect fees, record complaints, log visitors and approve leave requests, often using registers that are difficult to reconcile. This project delivers a centralised hostel management web application built with PHP, MySQL, Bootstrap and JavaScript. Students register online, submit room preferences and fee details, raise complaints and record visitors or leave requests. The allocation module matches students to available rooms while respecting capacity and preference rules. Wardens and administrators manage room inventory, verify payments, respond to complaints and view occupancy and fee dashboards, producing a transparent and auditable hostel operation.`,
    introduction: `Hostel administration is a high-volume administrative task with strict capacity limits. This project applies database-driven workflow management to that setting. Every room, bed, student, fee record and request is stored relationally, so the warden can answer questions about occupancy or dues instantly and students can see the status of their own requests.`,
    problem: `Paper-based hostel records make room allocation slow and unfair, fee arrears hard to identify and visitor or leave logs incomplete. There is no live view of which beds are free, no structured complaint tracking and no reliable history of previous allocations. Staff spend significant time reconciling registers instead of supporting students.`,
    existing: `Most hostels use a combination of paper files and spreadsheets. Room lists are updated manually, fee payments are noted in a register and complaints are communicated verbally or through messaging apps. Because records are not connected, a student may be allocated a room that is already full or a fee status may be missed at the time of allotment.`,
    proposed: `The proposed application stores rooms, beds, students, allocations, fees, complaints, visitors and leave requests in MySQL. An allocation algorithm checks room capacity and student preferences before assigning a bed and updates availability automatically. Students interact through a Bootstrap dashboard; wardens approve requests and verify payments; administrators configure hostels, blocks and rooms and view occupancy and fee recovery reports. JavaScript enhances forms with live availability feedback and inline validation.`,
    features: [
      'Student registration',
      'Hostel room allocation',
      'Room availability management',
      'Hostel fee tracking',
      'Complaint management',
      'Visitor records',
      'Leave requests',
      'Admin dashboard'
    ],
    modules: [
      'Student Registration & Profile Management',
      'Room & Bed Inventory Management',
      'Automated Room Allocation Engine',
      'Fee Tracking & Payment Verification',
      'Complaint Registration & Resolution',
      'Visitor Log Management',
      'Leave Request Approval Workflow',
      'Warden / Admin Dashboard & Occupancy Reports'
    ],
    software: 'XAMPP / WAMP (PHP 8, MySQL 8, Apache), Bootstrap 5, JavaScript, HTML5/CSS3, VS Code, phpMyAdmin',
    hardware: 'PC or laptop with 4 GB RAM; local server or PHP/MySQL hosting for multi-user access',
    image: 'hostel-management',
    featured: 0,
    price: 1899,
    original: 2999
  },
  {
    code: 'WEB06',
    slug: 'online-food-ordering-restaurant-management-web06',
    title: 'Online Food Ordering & Restaurant Management System',
    technology: 'React / Node.js / MySQL',
    short: 'A restaurant ordering platform with menu browsing, cart, live order tracking, kitchen queue management and sales analytics.',
    abstract: `Restaurants that take orders by phone or through third-party apps lose control of customer data and pay high commission fees. This project implements a direct online food ordering and restaurant management platform using React, Node.js and MySQL. Customers browse a categorized menu, customise items in a cart, place orders, track preparation and delivery status and view their order history. Restaurant staff manage menus and incoming orders through a dedicated panel; the kitchen sees a live order queue that moves each item through confirmed, preparing, ready and delivered states. Sales analytics summarise revenue, popular dishes and order volume so management can make informed decisions.`,
    introduction: `Food ordering is a familiar domain that exercises many important web development skills: menu data modelling, cart state, transactional orders, status workflows and role-based dashboards. This project brings those pieces together in a responsive full-stack application that can be demonstrated as a complete restaurant solution rather than a static menu page.`,
    problem: `Telephone ordering leads to misheard items, duplicate orders and no visibility of preparation progress. Third-party platforms hide customer relationships and charge commissions. Restaurant managers also lack a simple view of which dishes sell best at which times, making staffing and purchasing decisions guesswork.`,
    existing: `Small restaurants typically publish a PDF menu or social media album and accept orders by phone or messaging. Orders are written on paper tickets, status is communicated verbally and sales totals are calculated at the end of the day from receipts. Customers have no order history and no reliable estimate of when food will be ready.`,
    proposed: `The proposed system uses a React frontend and an Express/Node.js API with MySQL persistence. Menu items belong to categories and support add-on customisation. Carts are stored per customer; checkout creates an order header and itemised order lines in a transaction. A status state machine drives order tracking and the kitchen queue. The restaurant admin panel manages menu availability, processes orders and renders sales analytics from the stored order data.`,
    features: [
      'Restaurant menu',
      'Food categories',
      'Cart management',
      'Online orders',
      'Order tracking',
      'Kitchen order management',
      'Customer accounts',
      'Restaurant admin panel',
      'Sales analytics'
    ],
    modules: [
      'Menu & Food Category Management',
      'Customer Accounts & Cart Management',
      'Online Order Placement & Item Customisation',
      'Order Tracking & Status Updates',
      'Kitchen Order Queue Management',
      'Customer Order History',
      'Restaurant Admin Panel',
      'Sales Analytics & Popularity Reports'
    ],
    software: 'Node.js 18+, Express, React 18 with Vite, MySQL 8, JWT authentication, Postman, VS Code',
    hardware: 'PC with 8 GB RAM; local or cloud Node/MySQL deployment; internet access for package installation',
    image: 'food-ordering',
    featured: 0,
    price: 1999,
    original: 3199
  },
  {
    code: 'WEB07',
    slug: 'attendance-performance-analytics-web07',
    title: 'Real-Time Student Attendance & Performance Analytics Portal',
    technology: 'PHP / MySQL / JavaScript / Chart.js',
    short: 'An academic portal for recording attendance and marks, calculating percentages, visualising performance and flagging at-risk students.',
    abstract: `Student performance is influenced by attendance and assessment outcomes, yet many institutions record these separately and review them only at the end of a semester. This project presents a web-based attendance and performance analytics portal built with PHP, MySQL, JavaScript and Chart.js. Faculty can record daily attendance, enter subject-wise marks and view class-level trends through interactive charts. The application automatically computes attendance percentages, highlights students falling below the required threshold and generates exportable reports. Students can view their own attendance and performance summary, while administrators manage courses, subjects, faculty and reporting. Combining transactional records with visual analytics turns raw academic data into actionable insight.`,
    introduction: `Attendance and marks are among the most valuable data an institution collects, but they are often trapped in registers and spreadsheets. This portal stores them in a structured database and exposes them through role-specific dashboards. Faculty enter data quickly, students see their own standing and administrators receive early warnings before a semester is lost.`,
    problem: `Manual attendance registers are time-consuming to maintain and difficult to analyse. Calculating each student's percentage at mid-semester requires counting entries by hand, and subject-wise marks are rarely viewed alongside attendance. At-risk students are identified only after final results, leaving too little time for intervention.`,
    existing: `Departments use paper registers or separate Excel sheets for attendance and marks. Charts are prepared manually for meetings, low-attendance alerts depend on someone noticing a pattern and students can only ask faculty for their current status. There is no single source of truth for academic progress.`,
    proposed: `The proposed portal uses PHP and MySQL to store students, faculty, subjects, attendance sessions, attendance details and marks. Faculty mark attendance per session and enter marks per assessment; SQL aggregates compute attendance percentages and averages. Chart.js renders class trends, subject comparisons and individual performance curves on the client side. Students below a configurable threshold are automatically flagged with an alert, and reports can be exported for departmental review.`,
    features: [
      'Student and faculty management',
      'Attendance recording',
      'Attendance percentage calculation',
      'Subject-wise marks',
      'Student performance charts',
      'Low-attendance alerts',
      'Report generation',
      'Admin dashboard'
    ],
    modules: [
      'Student & Faculty Management',
      'Subject, Semester & Batch Configuration',
      'Daily Attendance Recording',
      'Attendance Percentage Calculation Engine',
      'Subject-wise Marks Entry & Analysis',
      'Interactive Performance Charts (Chart.js)',
      'Low-Attendance Alert Generation',
      'Report Export & Admin Dashboard'
    ],
    software: 'XAMPP / WAMP (PHP 8, MySQL 8, Apache), JavaScript, Chart.js, Bootstrap 5, HTML5/CSS3, VS Code',
    hardware: 'PC or laptop with 4 GB RAM; projector or computer lab for faculty attendance entry demonstrations',
    image: 'attendance-analytics',
    featured: 0,
    price: 1899,
    original: 2999
  },
  {
    code: 'WEB08',
    slug: 'secure-online-voting-election-management-web08',
    title: 'Secure Online Voting & Election Management System',
    technology: 'React / Node.js / MySQL',
    short: 'A verifiable online election platform with voter validation, candidate management, one-vote enforcement and closed-election result dashboards.',
    abstract: `College and organisational elections are commonly run with paper ballots, which are slow to count and difficult to audit. This project implements a secure online voting and election management system using React, Node.js and MySQL. Administrators create elections, register candidates, define voting windows and monitor turnout. Eligible voters are verified against a registered voter list before they can cast a ballot, and database constraints ensure that each verified voter can submit only one vote per election. Ballots remain hidden until the voting period closes, at which point a live result dashboard reveals totals, percentages and vote statistics. An audit-friendly design records verification and voting events without exposing who selected which candidate.`,
    introduction: `Online voting demands careful separation between voter identity and ballot choice. This project demonstrates that separation: the voter table confirms eligibility, a one-vote constraint protects integrity, and the vote record stores the chosen candidate without linking it to the voter in the result view. The React interface guides voters through verification and ballot submission while giving administrators full control over the election lifecycle.`,
    problem: `Paper elections require printing, polling booths and manual counting, and they produce results slowly. Simple online polls lack voter verification and allow repeat voting, undermining trust. Organisations need a system that proves who was eligible, prevents duplicate votes and presents results transparently only after the election closes.`,
    existing: `Elections are usually conducted with paper ballots or generic polling forms. Manual rolls are checked by volunteers, counting is slow and recounts are difficult. Generic online forms do not enforce eligibility or one-vote rules, and results may be visible while voting is still open, which can influence remaining voters.`,
    proposed: `The proposed application uses a React client and an Express/Node.js API with MySQL. Admin functions cover election creation, candidate management, voter list import and voting-period configuration. A verification step issues a single-use eligibility token per voter; a unique database constraint on (election_id, voter_id) enforces one vote. Vote queues remain concealed until the closing time, after which an automated state change publishes the result dashboard with seat totals, percentages and turnout statistics.`,
    features: [
      'Voter registration',
      'Voter verification',
      'Candidate management',
      'Election creation',
      'Voting period configuration',
      'One-vote-per-eligible-voter enforcement',
      'Live result dashboard after election closure',
      'Vote statistics',
      'Admin management'
    ],
    modules: [
      'Election Creation & Configuration',
      'Voter Registration & Verification Tokens',
      'Candidate Registration & Profile Management',
      'Voting Window & Election State Control',
      'Ballot Casting with One-Vote Constraint',
      'Result Tabulation & Post-Closure Publication',
      'Vote Statistics & Turnout Analytics',
      'Admin Account & Audit Event Management'
    ],
    software: 'Node.js 18+, Express, React 18 with Vite, MySQL 8, JWT authentication, bcrypt for verification data, Postman, VS Code',
    hardware: 'PC with 8 GB RAM; local or cloud Node/MySQL server; HTTPS recommended for real deployments',
    image: 'online-voting',
    featured: 0,
    price: 2299,
    original: 3599
  },
  {
    code: 'WEB09',
    slug: 'event-management-ticket-booking-web09',
    title: 'Event Management & Online Ticket Booking Platform',
    technology: 'PHP / MySQL / JavaScript / Bootstrap',
    short: 'An event platform where organisers publish events, sell tickets and manage attendees while users search, book and receive QR-based tickets.',
    abstract: `Event organisers often manage registrations through spreadsheets and payment confirmations through manual messages, which leads to duplicate bookings and confusion at the entrance. This project implements an event management and online ticket booking platform in PHP, MySQL, JavaScript and Bootstrap. Organisers create events, assign categories, publish schedules and ticket inventory, manage registrations and track attendees. Users discover events through search and category filters, register online, book tickets, receive a booking confirmation and present a QR-based ticket at the venue. The system tracks capacity, generates unique ticket codes, supports check-in validation and produces event analytics covering registrations, ticket sales and attendance.`,
    introduction: `Ticketing combines catalogue browsing, inventory control, payment-status handling and physical validation. This project models that chain end to end. Events and ticket tiers live in MySQL, bookings reserve inventory atomically, confirmation pages render a QR ticket tied to a unique code and the organiser panel can scan or verify that code at the door.`,
    problem: `Manual event registration produces duplicate entries, overbooking and long queues at check-in. Attendees have no self-service way to view their bookings, organisers cannot see live ticket sales and QR validation is absent, making it easy for an invalid or duplicated ticket to enter. A unified booking platform is needed.`,
    existing: `Organisers typically circulate a form and collect payments by bank transfer or messaging. Names are consolidated into a spreadsheet, tickets are generated manually and entry is allowed after searching the list. Seat or capacity limits are checked by hand, and post-event reporting requires additional manual work.`,
    proposed: `The proposed platform stores events, categories, ticket tiers, bookings, attendees and check-in records in MySQL. A PHP backend enforces capacity checks when a booking is confirmed, records payment status and generates a unique ticket identifier rendered as a QR code on the confirmation page. JavaScript improves search and form validation, while Bootstrap keeps the interface responsive. Organisers use a protected dashboard to manage events, view bookings, scan tickets and review attendance and sales analytics.`,
    features: [
      'Event creation',
      'Event categories',
      'Event search',
      'Online registration',
      'Ticket booking',
      'Booking confirmation',
      'QR-based ticket generation',
      'Attendee management',
      'Event analytics'
    ],
    modules: [
      'Event Creation & Schedule Management',
      'Event Category Management',
      'Event Search & Discovery',
      'Online Registration & Attendee Profiles',
      'Ticket Booking & Capacity Control',
      'Booking Confirmation & QR Ticket Generation',
      'Check-in & Attendee Management',
      'Event Analytics & Sales Reports'
    ],
    software: 'XAMPP / WAMP (PHP 8, MySQL 8, Apache), Bootstrap 5, JavaScript, QR code generation library, HTML5/CSS3, VS Code',
    hardware: 'PC or laptop with 4 GB RAM; internet access for QR library installation; smartphone or webcam for QR check-in demonstration',
    image: 'event-ticketing',
    featured: 1,
    price: 1999,
    original: 3199
  }
];

const insertSql = `
  INSERT INTO projects (
    project_code, title, slug, category_id, domain_slug, technology, ieee_year,
    price, original_price, short_description, abstract, introduction,
    problem_statement, existing_system, proposed_system, modules,
    key_features, software_requirements, hardware_requirements,
    demo_video_url, base_paper_url, image_url, is_featured, is_active
  ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1)
`;

/** Insert only projects whose code and slug are both unused. */
async function seedWebDevProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    for (const project of projects) {
      const [existing] = await connection.execute(
        'SELECT id FROM projects WHERE project_code = ? OR slug = ? LIMIT 1',
        [project.code, project.slug]
      );

      if (existing.length > 0) {
        skipped += 1;
        console.log(`↷ Skipped ${project.code} — code or slug already exists.`);
        // eslint-disable-next-line no-continue
        continue;
      }

      const imageUrl = findCardImage(project.image);

      await connection.execute(insertSql, [
        project.code,
        project.title,
        project.slug,
        11, // Legacy PHP Projects category used by the existing Web Development entry.
        'web-development', // Authoritative domain (domain id 4).
        project.technology,
        2026,
        project.price,
        project.original,
        project.short,
        project.abstract,
        project.introduction,
        project.problem,
        project.existing,
        project.proposed,
        JSON.stringify(project.modules),
        JSON.stringify(project.features),
        project.software,
        project.hardware,
        '', // demo_video_url — empty string keeps admin editor inputs controlled.
        '', // base_paper_url — empty string keeps admin editor inputs controlled.
        imageUrl,
        project.featured
      ]);

      inserted += 1;
      console.log(`+ Inserted ${project.code} — ${project.title}`);
    }

    await connection.commit();
    console.log(`\nWeb Development seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('Web Development seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedWebDevProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedWebDevProjects, projects };
