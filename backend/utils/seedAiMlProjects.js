/**
 * Idempotent seed for exactly two additional Artificial Intelligence & Machine
 * Learning projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug that already exists, so the script can be re-run.
 *  - Uses the existing AI & ML category (id 3) and domain (id 1,
 *    slug `ai-machine-learning`) without creating either.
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
    (name) => name.startsWith(`card_image-aiml-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'AIML01',
    slug: 'ai-powered-fake-news-detection-fact-verification-aiml01',
    title: 'AI-Powered Fake News Detection & Fact Verification System',
    technology: 'Python, Machine Learning, NLP, React, Node.js, MySQL',
    short: 'An intelligent fact-checking platform that analyses news articles and headlines with NLP and machine learning, then returns a real/fake prediction with a credibility score.',
    abstract: `Online news spreads faster than it can be verified, and misleading headlines often reach readers before any correction is published. This project implements an AI-powered fake news detection and fact verification system that accepts a headline and article text, preprocesses the content with Natural Language Processing techniques, and classifies it as likely real or likely fake using a trained machine learning model. Alongside the prediction, the system calculates a credibility score and highlights the textual signals that influenced the decision so the result is understandable rather than a black-box verdict. A React frontend provides submission forms, visual score gauges and analysis history, while a Node.js API coordinates storage and model inference in MySQL. Separate user and administrator dashboards show analysis volume, prediction distribution and recently submitted content. The project demonstrates practical NLP feature extraction, explainable classification, role-based access and responsive full-stack development.`,
    introduction: `Social media and digital news portals have made it easy for anyone to publish and share information. The same speed that helps genuine reporting spread also allows fabricated stories to reach large audiences. This project treats fake news detection as an applied text-classification problem: submitted articles are converted into clean, structured features, scored by a machine learning classifier and presented through a transparent credibility dashboard. Users can revisit earlier analyses, and administrators can monitor overall usage and prediction trends.`,
    problem: `Readers have no reliable, immediate way to judge whether a forwarded article is trustworthy. Manual fact checking is slow and cannot keep pace with the volume of online content. Keyword-only checks are easily fooled by sensational wording, and most available tools return a verdict without explaining why it was reached. There is a need for a system that combines textual analysis, a measurable credibility score and a simple interface for repeated use.`,
    existing: `Existing approaches rely on manual verification by journalists or simple keyword matching on social platforms. Users typically check a few trusted sites by hand, and there is no persistent record of what was checked or why a story was considered suspicious. Such methods are subjective, slow and do not scale to the number of articles circulating daily.`,
    proposed: `The proposed system uses Python for text preprocessing and machine learning, React for the responsive interface, Node.js for the API layer and MySQL for users, submissions, analysis results and history. Text is cleaned, tokenised and transformed into numerical features before classification. The model returns a probability that drives both the real/fake label and a percentage credibility score. Explanation fields surface influential terms and signals. Role-based dashboards give users their analysis history with statistics and give administrators aggregate counts, distribution charts and moderation views.`,
    features: [
      'User registration and login',
      'News text and headline submission',
      'NLP-based text preprocessing',
      'Machine learning fake news classification',
      'Real/fake prediction',
      'Credibility score visualization',
      'News analysis history',
      'Dashboard with statistics',
      'Admin dashboard',
      'Responsive web interface'
    ],
    modules: [
      'Authentication & User Profiles',
      'News Headline and Article Submission',
      'Text Cleaning, Tokenisation & NLP Feature Extraction',
      'Machine Learning Fake News Classifier',
      'Real/Fake Prediction & Credibility Scoring',
      'Prediction Explanation & Influential Signal Display',
      'Personal News Analysis History',
      'User Statistics Dashboard',
      'Admin Monitoring & Moderation Dashboard',
      'Responsive React Interface'
    ],
    software: 'Python 3.10+, NLTK or spaCy, scikit-learn, Node.js 18+, Express, React 18 with Vite, MySQL 8, Postman, VS Code',
    hardware: 'PC or laptop with 8 GB RAM; local Python/Node.js development environment with MySQL, or a small cloud VM for deployment',
    image: 'fake-news',
    featured: 0,
    price: 2499,
    original: 3899
  },
  {
    code: 'AIML02',
    slug: 'machine-learning-student-performance-prediction-early-warning-aiml02',
    title: 'Machine Learning-Based Student Performance Prediction & Early Warning System',
    technology: 'Python, Scikit-learn, Flask, React, MySQL, Pandas',
    short: 'An academic early-warning platform that analyses marks, attendance, assignments and learning activity to predict student performance and flag learners at academic risk.',
    abstract: `Academic problems are usually visible in data before they appear in final results: falling attendance, missed assignments and declining internal marks all signal that a student may need support. This project implements a machine learning-based student performance prediction and early warning system that combines those indicators into a risk assessment. Academic records are managed through a React interface and a Flask API, cleaned and analysed with Pandas, and passed to a scikit-learn model that predicts likely performance and classifies each student as low, medium or high risk. Interactive charts show attendance trends, internal mark patterns and assignment completion, while automatic alerts notify faculty when a student crosses a risk threshold. Students see their own progress and recommendations, faculty receive a prioritised intervention list, and administrators manage users, academic data and reports. The system turns routine academic records into timely, actionable guidance.`,
    introduction: `Early intervention is one of the most effective ways to improve student outcomes. This project brings together the data institutions already collect — attendance, internal marks, assignment scores and learning activity — and applies supervised machine learning to estimate future performance. Rather than replacing faculty judgement, the prediction model highlights students who deserve attention earlier, with charts and explanations that make the alert understandable.`,
    problem: `Colleges often review academic performance only after end-semester results, when there is little time to recover. Attendance, assignment and marks data are stored in separate registers or spreadsheets, so no single view shows a student's overall trajectory. Faculty must manually scan many records to identify at-risk learners, and students rarely receive a clear warning while action is still possible.`,
    existing: `Institutions commonly maintain attendance in paper registers, internal marks in spreadsheets and assignment records in separate folders or messaging threads. Reports are prepared manually at the end of a term. There is no predictive analysis, no consistent risk classification and no automatic alerting, so academic support is reactive rather than preventive.`,
    proposed: `The proposed system uses MySQL to store student profiles, attendance sessions, internal marks, assignment scores and learning activity. A Flask API exposes academic data management and prediction endpoints; Pandas cleans and aggregates the records; and a scikit-learn model trained on historical outcomes predicts performance bands and assigns a risk level. React dashboards present charts, risk lists and early warning alerts to faculty, a focused progress view to students and management controls to administrators. Configurable thresholds let the institution tune when an alert is raised, and generated reports support departmental review.`,
    features: [
      'Student academic data management',
      'Attendance analysis',
      'Internal marks analysis',
      'Assignment performance tracking',
      'Machine learning-based performance prediction',
      'Student risk classification',
      'Academic performance charts',
      'Early warning alerts',
      'Faculty dashboard',
      'Student dashboard',
      'Academic reports',
      'Admin management'
    ],
    modules: [
      'Student and Faculty Account Management',
      'Academic Data Entry for Marks, Attendance and Assignments',
      'Data Cleaning and Feature Engineering with Pandas',
      'Performance Prediction Model with scikit-learn',
      'Student Risk Classification and Threshold Configuration',
      'Attendance and Internal Marks Analysis Charts',
      'Assignment Performance Tracking',
      'Early Warning Alert Generation',
      'Faculty Intervention Dashboard',
      'Student Progress Dashboard',
      'Academic Report Generation',
      'Administrator Management Controls'
    ],
    software: 'Python 3.10+, scikit-learn, Pandas, Flask, React 18 with Vite, MySQL 8, NumPy, Postman, VS Code',
    hardware: 'PC or laptop with 8 GB RAM; local Python/Flask and MySQL setup for development; deployable on a small local or cloud server',
    image: 'student-performance',
    featured: 0,
    price: 2299,
    original: 3599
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
async function seedAiMlProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [3]);
    if (category.length === 0 || category[0].slug !== 'ai-machine-learning') {
      throw new Error('Expected category id 3 to be the existing AI & Machine Learning category.');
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
        3, // Existing AI & Machine Learning category.
        'ai-machine-learning', // Authoritative domain (domain id 1).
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
    console.log(`\nAI & ML seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('AI & ML seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedAiMlProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedAiMlProjects, projects };
