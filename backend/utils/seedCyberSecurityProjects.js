/**
 * Idempotent seed for exactly two additional Cyber Security projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug/title that already exists, so the script can be re-run.
 *  - Uses the existing Cyber Security domain (id 7, slug `cyber-security`).
 *    Like the original JV01 row, these projects use category id 1; the
 *    authoritative domain is always stored explicitly in `domain_slug`.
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
    (name) => name.startsWith(`card_image-cyber-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'SEC01',
    slug: 'ai-phishing-email-detection-threat-analysis-sec01',
    title: 'AI-Based Phishing Email Detection & Cyber Threat Analysis System',
    technology: 'Python, Machine Learning, NLP, Flask, React, MySQL',
    short: 'An intelligent security platform that analyses email content, suspicious URLs and sender details with machine learning and NLP to classify phishing threats.',
    abstract: `Phishing remains one of the most effective attack vectors because it targets human trust rather than software bugs. This project implements an AI-based phishing email detection and cyber threat analysis system that examines messages and assigns a measurable risk level. Python and natural language processing techniques extract features from email text, subject lines, sender domains and embedded URLs, checking for deceptive links, urgent language and known suspicious patterns. A trained machine learning classifier combines these signals into a phishing probability and an overall risk score. A Flask REST API exposes analysis, history and reporting endpoints, while a React interface lets users register, submit email text for analysis, inspect highlighted suspicious keywords and URLs, and review previous assessments. MySQL stores users, analyses, threat categories and generated reports. An analytics dashboard aggregates threat trends and classifier outcomes, and an admin dashboard manages accounts and system data. The project demonstrates practical NLP feature extraction, classifier integration, explainable risk scoring and a complete full-stack security workflow.`,
    introduction: `Phishing emails are designed to look routine, so individuals and organisations need a fast second opinion. This system accepts an email message, inspects its text, links and sender information with NLP and machine learning, and returns a risk score plus the specific indicators that triggered it. Every analysis is stored so patterns can be reviewed over time.`,
    problem: `Basic email filters rely on blacklists and simple keyword rules, which miss novel phishing campaigns and produce false positives. Users rarely know why a message was flagged, and there is no structured history or analytics that shows which threat patterns are most common. Manual review is slow and inconsistent.`,
    existing: `Most users judge suspicious email by eye or rely on default spam filters that provide a single verdict without explanation. Security teams may use separate URL scanners and reporting tools, leaving message analysis, indicator highlighting and historical reporting disconnected from one another.`,
    proposed: `The proposed system uses Python with NLP preprocessing to tokenise and clean email text, extract sender and URL features and detect suspicious keywords. A supervised machine learning classifier produces a phishing probability that is mapped to a threat level and email risk score. A Flask API stores analysis records in MySQL and serves them to a React dashboard that shows score, indicators, history and analytics. Registered users can submit messages and generate security reports; administrators manage users and review system-wide threat data. The design separates feature extraction, classification, storage, reporting and administration so the model or interface can be improved independently.`,
    features: [
      'User registration and login',
      'Email text analysis',
      'Suspicious URL analysis',
      'Phishing detection',
      'Machine learning classification',
      'Threat level assessment',
      'Suspicious keyword identification',
      'Email risk score',
      'Threat analysis history',
      'Security analytics dashboard',
      'Admin dashboard',
      'Security report generation'
    ],
    modules: [
      'User Registration, Login and Role Control',
      'Email Text Submission and Validation',
      'NLP Text Cleaning, Tokenisation and Feature Extraction',
      'Sender Domain and URL Reputation Feature Checks',
      'Suspicious Keyword and Phrase Identification',
      'Machine Learning Phishing Classifier',
      'Threat Level and Email Risk Score Calculation',
      'Analysis History Storage in MySQL',
      'Security Analytics Dashboard with Threat Trends',
      'Flask REST Analysis and Reporting API',
      'Security Report Generation',
      'Admin Dashboard for Users and Records'
    ],
    software: 'Python 3.10+, scikit-learn, NLTK or spaCy, pandas, Flask, React, MySQL 8, Chart.js or Recharts, HTML5/CSS3 and JavaScript',
    hardware: 'PC or laptop with 8 GB RAM; no specialist hardware required; deployable on a local server or small cloud instance with MySQL available',
    image: 'phishing-detection',
    featured: 0,
    price: 3299,
    original: 5199
  },
  {
    code: 'SEC02',
    slug: 'web-vulnerability-assessment-security-monitoring-sec02',
    title: 'Web Application Vulnerability Assessment & Security Monitoring System',
    technology: 'Python, Flask, React, MySQL, OWASP Security Standards',
    short: 'A security assessment platform for authorised web applications that records findings, classifies vulnerability severity and generates remediation reports.',
    abstract: `Web applications are frequently deployed with avoidable configuration mistakes and input-handling flaws. This project provides a web-based vulnerability assessment and security monitoring platform for authorised targets. It manages target registration, assessment runs and common vulnerability checks aligned with OWASP security standards, including configuration reviews for headers, cookies, error handling and exposure settings. Python components execute the checks through a controlled scanner service; a Flask API stores assessments, findings, severity ratings and remediation notes in MySQL. React screens let users register an authorised target, start or schedule an assessment, browse a findings dashboard with severity categories, review assessment history and export vulnerability reports that include recommended fixes. An admin area manages users, targets and assessment data. The system is explicitly scoped to applications the user owns or is authorised to test, and it emphasises documentation and remediation rather than exploitation. It demonstrates secure development practices, assessment workflow design, severity classification and security reporting.`,
    introduction: `A vulnerability assessment is useful only when findings are clear, classified and tied to a fix. This platform registers an authorised web application, runs common configuration and input-validation checks, then records each finding with a severity level and remediation recommendation. Dashboards and reports turn technical results into an actionable work list for developers.`,
    problem: `Security reviews are often ad-hoc, undocumented and repeated from scratch for every application. Findings are stored in chat messages or spreadsheets without consistent severity labels, and developers receive little guidance on how to fix them. There is also no reliable history to show whether a previously reported issue was resolved.`,
    existing: `Teams typically run a one-off scan tool, copy raw output into a document and rely on manual judgement to prioritise issues. Authorisation is tracked informally, configuration checks vary between reviewers and reports rarely include structured remediation advice or a comparable assessment history.`,
    proposed: `The proposed platform stores authorised targets, assessment runs and findings in MySQL through a Flask API. Python scanner modules perform non-destructive checks mapped to OWASP categories, recording evidence, severity and a recommended remediation for each result. React screens provide target registration, assessment management, a findings dashboard grouped by severity, assessment history and report generation. Access control separates normal users from administrators, who manage accounts, targets and system-wide records. All checks require explicit authorisation for the target, and the system reports configuration weaknesses without attempting unauthorised exploitation. Separation of scanning, storage, presentation and reporting allows new checks to be added cleanly.`,
    features: [
      'User authentication',
      'Authorized target registration',
      'Security assessment management',
      'Common vulnerability assessment',
      'Security configuration checks',
      'Vulnerability classification',
      'Severity categorization',
      'Security findings dashboard',
      'Assessment history',
      'Vulnerability reports',
      'Remediation recommendations',
      'Admin management'
    ],
    modules: [
      'User Authentication and Role-Based Access',
      'Authorised Target Registration and Verification',
      'Assessment Creation, Scheduling and Run Management',
      'OWASP-Aligned Common Vulnerability Checks',
      'Security Header, Cookie and Configuration Review',
      'Vulnerability Classification and Evidence Capture',
      'Severity Categorisation Engine',
      'Security Findings Dashboard',
      'Assessment History and Comparison',
      'Vulnerability Report Generation',
      'Remediation Recommendation Library',
      'Admin Management of Users, Targets and Records'
    ],
    software: 'Python 3.10+, Requests, BeautifulSoup, Flask, React, MySQL 8, OWASP ASVS and Top 10 guidance, Chart.js or Recharts, HTML5/CSS3 and JavaScript',
    hardware: 'PC or laptop with 8 GB RAM and internet access for authorised target scanning; deployable on a local server or small cloud instance with MySQL available',
    image: 'vulnerability-assessment',
    featured: 0,
    price: 3499,
    original: 5499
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

/** Insert only projects whose code, slug or title is unused. */
async function seedCyberSecurityProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [1]);
    if (category.length === 0 || category[0].slug !== 'java-projects') {
      throw new Error('Expected category id 1 to match the category used by the existing JV01 project.');
    }

    for (const project of projects) {
      const [existing] = await connection.execute(
        'SELECT id FROM projects WHERE project_code = ? OR slug = ? OR title = ? LIMIT 1',
        [project.code, project.slug, project.title]
      );

      if (existing.length > 0) {
        skipped += 1;
        console.log(`↷ Skipped ${project.code} — code, slug or title already exists.`);
        // eslint-disable-next-line no-continue
        continue;
      }

      const imageUrl = findCardImage(project.image);

      await connection.execute(insertSql, [
        project.code,
        project.title,
        project.slug,
        1, // Same category as the existing JV01 Cyber Security row.
        'cyber-security', // Authoritative domain (domain id 7).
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
    console.log(`\nCyber Security seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('Cyber Security seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedCyberSecurityProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedCyberSecurityProjects, projects };
