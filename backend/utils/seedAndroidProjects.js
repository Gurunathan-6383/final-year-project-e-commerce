/**
 * Idempotent seed for exactly three additional Android Development projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug that already exists, so the script can be re-run.
 *  - Uses the existing Android Projects category (id 6) and domain (id 5,
 *    slug `android-projects`) without creating either.
 *  - Resolves card images at runtime so image-format changes cannot leave a
 *    broken `/uploads/images/...` link behind.
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const { UPLOAD_ROOT } = require('../config/uploads');
const IMAGES_DIR = path.join(UPLOAD_ROOT, 'images');

const findCardImage = (key) => {
  const match = fs.readdirSync(IMAGES_DIR).find(
    (name) => name.startsWith(`card_image-android-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'AND02',
    slug: 'smart-personal-expense-tracker-budget-planner-and02',
    title: 'Smart Personal Expense Tracker & Budget Planner',
    technology: 'Android, Kotlin, Firebase, SQLite, MPAndroidChart',
    short: 'An Android financial management app that tracks income and expenses, manages monthly budgets, sends budget alerts and presents interactive spending analytics.',
    abstract: `Personal finance management is difficult when income, expenses and budgets are scattered across memory, notes and receipts. This project implements a smart Android expense tracker and budget planner that keeps all financial activity in one place. Built with Kotlin in Android Studio, the application supports user registration and login through Firebase Authentication while SQLite provides fast local storage of transactions and budgets, with Firebase used for cloud backup and synchronisation. Users record income and expenses, assign categories, set monthly budgets and receive alerts when spending approaches or exceeds the configured limit. The dashboard summarises balance, income, expenditure and category distribution using MPAndroidChart, while a filterable transaction history and monthly reports turn raw entries into actionable insight. Data backup protects records across device changes and reinstalls. The project demonstrates Android UI design, local and cloud persistence, notification handling, chart integration and a practical approach to personal financial discipline.`,
    introduction: `Budgeting becomes effective only when spending is visible. This Android application records income and expenses as they happen, groups them into categories and compares them against a monthly budget. Interactive charts and limit alerts make the current financial position clear immediately, and monthly reports help users adjust habits over time.`,
    problem: `Many users rely on informal notes or bank statements to understand spending. This makes it easy to overshoot a budget without noticing, and category-level patterns remain invisible. Existing spreadsheet approaches require manual updates and offer no mobile alerts, while a purely online tool may not work reliably without connectivity.`,
    existing: `Users typically track expenses in paper notebooks, phone notes or spreadsheets, with budgets kept separately. There is no automatic categorisation view, no timely budget warning and no unified dashboard that combines balance, trends and recent transactions. Records are also easy to lose when a device is replaced.`,
    proposed: `The proposed application stores transactions and budgets in SQLite for offline access and synchronises them with Firebase for authentication and backup. Kotlin screens support registration, income/expense entry, category selection, monthly budget configuration and transaction history. Budget logic compares cumulative spending with the configured limit and raises an alert near the threshold. MPAndroidChart renders spending trends and category breakdowns on a dashboard, and monthly reports aggregate the same records. The design separates UI, local persistence, cloud sync and analytics so each part can be maintained independently.`,
    features: [
      'User registration and login',
      'Income tracking',
      'Expense tracking',
      'Expense categorization',
      'Monthly budget setting',
      'Budget limit alerts',
      'Spending analytics',
      'Interactive charts',
      'Transaction history',
      'Monthly reports',
      'Data backup',
      'Dashboard'
    ],
    modules: [
      'Firebase Registration and Login',
      'Income and Expense Entry Forms',
      'Expense Category Management',
      'SQLite Local Transaction Storage',
      'Monthly Budget Configuration',
      'Budget Threshold Alert Engine',
      'MPAndroidChart Spending Analytics',
      'Filterable Transaction History',
      'Monthly Report Generation',
      'Firebase Cloud Backup and Sync',
      'Financial Dashboard',
      'Responsive Android Material Interface'
    ],
    software: 'Android Studio, Kotlin, Android SDK, Firebase Authentication and Cloud Firestore/Realtime Database, SQLite, MPAndroidChart, Material Components and Gradle',
    hardware: 'Android smartphone or emulator running Android 8.0 (API 26) or higher with 2 GB RAM and internet access for Firebase synchronisation',
    image: 'expense-tracker',
    featured: 0,
    price: 1999,
    original: 3299
  },
  {
    code: 'AND03',
    slug: 'smart-medicine-reminder-healthcare-monitoring-and03',
    title: 'Smart Medicine Reminder & Healthcare Monitoring App',
    technology: 'Android, Kotlin, Firebase, SQLite, Android Notifications',
    short: 'An Android healthcare app that manages medicine schedules and dosages, delivers timed notifications, tracks medication history and maintains basic health records.',
    abstract: `Forgetting a dose or losing track of a treatment schedule is a common problem for patients managing daily or multiple medicines. This project delivers a healthcare-focused Android application that keeps medicine schedules, reminders and basic records together. Developed in Kotlin with Android Studio, it uses Firebase Authentication for secure user accounts and cloud synchronisation, while SQLite stores medicine lists, reminder timings and medication history locally so the app remains useful offline. Users add medicine names and dosages, define repeating schedules and receive reliable Android notifications at the prescribed times. Each reminder can be marked as taken, missed or snoozed, producing a medication history that supports follow-up. The app also maintains basic health records such as blood pressure, weight and checkup dates, and provides separate doctor appointment reminders. A clear user dashboard brings today's pending doses, upcoming appointments and reminder statistics into one view. The project demonstrates notification scheduling, local and cloud data handling and a calm, accessible healthcare interface.`,
    introduction: `Medication adherence depends on timely, visible reminders. This Android application lets a patient record each medicine with its dosage and schedule, then delivers notifications when a dose is due. Taken and missed states are recorded, basic health measurements can be logged, and a dashboard summarises the day so nothing important is overlooked.`,
    problem: `Paper charts, phone alarms and memory are unreliable for complex medicine schedules. Alarms do not identify which medicine or dosage is due, do not record whether the dose was actually taken and cannot share progress with a caregiver. Health measurements and appointment dates are often stored separately, making review difficult.`,
    existing: `Patients typically use generic phone alarms, notes or printed timetables. These provide a prompt but no medicine identity, dosage detail, adherence history or health record. There is no synchronisation across devices and no structured way to review recent medication behaviour or upcoming appointments.`,
    proposed: `The proposed Kotlin application stores medicines, schedules and adherence records in SQLite and synchronises user data through Firebase. Android notification services schedule and deliver dose reminders even when the app is not open; the notification identifies the medicine and dosage. Users mark doses as taken or missed, and the resulting history is shown in the dashboard alongside basic health records and appointment reminders. Firebase synchronisation keeps records available when a device is replaced. Separate modules handle authentication, medicine management, scheduling, notifications, history, health records and dashboard presentation.`,
    features: [
      'User registration and login',
      'Medicine management',
      'Medicine name and dosage entry',
      'Reminder scheduling',
      'Daily medicine notifications',
      'Medication history',
      'Reminder status tracking',
      'Basic health records',
      'Doctor appointment reminders',
      'Firebase synchronization',
      'User dashboard'
    ],
    modules: [
      'Firebase User Registration and Login',
      'Medicine Name and Dosage Management',
      'Repeating Reminder Schedule Builder',
      'Android Notification Scheduling Service',
      'Daily Medicine Reminder Notifications',
      'Taken / Missed / Snoozed Status Tracking',
      'Medication History and Adherence View',
      'Basic Health Record Entry',
      'Doctor Appointment Reminders',
      'Firebase Cloud Synchronisation',
      'SQLite Local Medicine Storage',
      'User Dashboard'
    ],
    software: 'Android Studio, Kotlin, Android SDK (API 26+), Firebase Authentication and Cloud Firestore, SQLite, Android Notification/WorkManager APIs, Material Components and Gradle',
    hardware: 'Android smartphone or emulator running Android 8.0 (API 26) or higher with notification permissions enabled and internet access for Firebase sync',
    image: 'medicine-reminder',
    featured: 0,
    price: 2199,
    original: 3499
  },
  {
    code: 'AND04',
    slug: 'smart-student-campus-companion-academic-management-and04',
    title: 'Smart Student Campus Companion & Academic Management App',
    technology: 'Android, Kotlin, Firebase, SQLite, Android Studio',
    short: 'A campus Android app centralising class timetables, attendance, assignments, exam schedules, academic notifications and progress tracking for students.',
    abstract: `Students manage academic information across notices, emails, messaging groups and paper diaries, which makes deadlines easy to miss and progress hard to judge. This project implements a smart student campus companion and academic management application in Kotlin using Android Studio. Firebase Authentication provides student login and profile management, SQLite keeps timetable, attendance and assignment data available offline, and Firebase delivers cloud synchronisation and academic notifications. The application presents a daily class timetable, records attendance and calculates attendance percentage, manages assignments with deadlines, and shows exam schedules alongside faculty announcements. A progress dashboard consolidates semester performance into charts and key indicators such as CGPA and subject-wise attendance. Academic notifications warn about approaching submission dates and newly published notices. By combining the information a student needs each day into one mobile platform, the system reduces missed deadlines and makes academic standing visible at a glance. The project demonstrates Android navigation patterns, local/cloud data strategies, notification delivery and student-centred dashboard design.`,
    introduction: `A student's day depends on several pieces of information: where the next class is, whether attendance is safe, what is due and when exams are scheduled. This campus companion gathers those items into one Android app. It shows a class timetable and attendance percentage, tracks assignments and deadlines, delivers academic notifications and summarises progress on a dashboard.`,
    problem: `Academic information is fragmented across noticeboards, class groups, emails and handwritten planners. Deadlines are missed because they are buried in chat messages, attendance is discovered only at the end of the semester and exam dates are easy to overlook. There is no single place that combines daily schedule, subject performance and upcoming obligations.`,
    existing: `Students currently check separate sources for each need: a timetable image or PDF, attendance registers, assignment messages, noticeboards and exam circulars. These sources are not synchronised, produce duplicate reminders and offer no consolidated view of academic progress or deadline urgency.`,
    proposed: `The proposed Android application uses Kotlin with SQLite for offline timetable, attendance and assignment records, and Firebase for authentication, profile data, cloud sync and push notifications. Students log in and view a personalised class timetable, mark or import attendance and see an attendance percentage with a low-attendance warning. Assignment titles, subjects and deadlines are managed in the app and surfaced in an ordered list with approaching-deadline notifications. Exam schedules and faculty announcements appear in a notification feed, while an academic progress dashboard charts subject performance and semester indicators. Firebase integration keeps data current across devices and supports role-based announcement delivery.`,
    features: [
      'Student login and profile',
      'Class timetable',
      'Attendance tracking',
      'Attendance percentage',
      'Assignment management',
      'Assignment deadlines',
      'Academic notifications',
      'Exam schedules',
      'Academic progress dashboard',
      'Faculty announcements',
      'Firebase integration'
    ],
    modules: [
      'Firebase Student Login and Profile',
      'Daily and Weekly Class Timetable',
      'Subject-wise Attendance Tracking',
      'Attendance Percentage and Low-Attendance Warning',
      'Assignment Entry and Deadline Management',
      'Academic and Deadline Notifications',
      'Exam Schedule View',
      'Faculty Announcement Feed',
      'Academic Progress Dashboard and Charts',
      'SQLite Offline Storage',
      'Firebase Cloud Synchronisation',
      'Material Android Navigation Interface'
    ],
    software: 'Android Studio, Kotlin, Android SDK, Firebase Authentication, Cloud Firestore and Cloud Messaging, SQLite, MPAndroidChart, Material Components and Gradle',
    hardware: 'Android smartphone or emulator running Android 8.0 (API 26) or higher with 2 GB RAM and internet access for Firebase notifications and synchronisation',
    image: 'campus-companion',
    featured: 0,
    price: 2099,
    original: 3399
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
async function seedAndroidProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [6]);
    if (category.length === 0 || category[0].slug !== 'android-projects') {
      throw new Error('Expected category id 6 to be the existing Android Projects category.');
    }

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
        6, // Existing Android Projects category.
        'android-projects', // Authoritative domain (domain id 5).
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
    console.log(`\nAndroid seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('Android seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedAndroidProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedAndroidProjects, projects };
