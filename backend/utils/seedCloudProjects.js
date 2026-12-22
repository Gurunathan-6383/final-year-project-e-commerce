/**
 * Idempotent seed for exactly three additional Cloud Computing projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug that already exists, so the script can be re-run.
 *  - Uses the existing Cloud Computing domain (id 6, slug `cloud-computing`).
 *    Like the original CLOUD01 row, these projects use category id 1; the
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
    (name) => name.startsWith(`card_image-cloud-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'CLOUD02',
    slug: 'serverless-cloud-application-deployment-management-cloud02',
    title: 'Serverless Cloud-Based Online Application Deployment & Management System',
    technology: 'React, Node.js, AWS Lambda, API Gateway, DynamoDB, CloudWatch',
    short: 'A serverless deployment and management platform for web apps and APIs with Lambda execution, API Gateway routing, live status, logs and usage analytics.',
    abstract: `Traditional application deployment requires provisioning, patching and scaling servers even when traffic is intermittent. This project implements a serverless cloud application deployment and management platform where applications and backend APIs run as event-driven functions without server administration. A React dashboard talks to a Node.js management service that configures AWS Lambda functions, API Gateway routes and DynamoDB tables for each registered application. Deployment packages are uploaded, versioned and published through the platform; incoming HTTP requests are routed by API Gateway to the appropriate Lambda function, which reads or writes DynamoDB state. CloudWatch supplies execution logs, invocation metrics and error/failure data, which the dashboard presents as application status, function execution history, resource monitoring and usage analytics. User registration and authentication control who can deploy and view applications, while an admin area manages users and platform-wide settings. The system demonstrates event-driven architecture, Infrastructure-as-a-Service abstraction, serverless observability and a complete deployment workflow suitable for a cloud computing final-year project.`,
    introduction: `Serverless computing lets developers ship features without managing servers. This project turns that idea into a usable platform: users register an application, deploy functions and API routes, and then watch invocations, logs and errors from one dashboard. The infrastructure is created and monitored through AWS services rather than maintained manually.`,
    problem: `Deploying even a small web application traditionally involves server setup, operating-system maintenance, capacity planning and monitoring configuration. These fixed costs remain whether the application receives ten requests or ten thousand. Developers also struggle to connect deployment, execution logs and usage data in a single view, which slows debugging and capacity decisions.`,
    existing: `Applications are commonly deployed on always-on virtual machines or shared hosting. Scaling requires manual resizing or preconfigured autoscaling groups, logs live in separate tooling and usage reports are produced after the fact. There is no unified workflow that lets a user deploy code, expose an API and immediately inspect execution behaviour.`,
    proposed: `The proposed platform uses React for the control dashboard and Node.js for the orchestration API. On deployment it creates or updates AWS Lambda functions, configures API Gateway methods and provisions DynamoDB tables. Each request triggers a Lambda invocation; CloudWatch logs and metrics are collected and displayed as function logs, execution history, status and error monitoring. Usage analytics aggregate invocations, duration and failure rates over time. Authentication restricts deployment and viewing to registered users, and an admin management area oversees accounts and platform configuration. The architecture separates orchestration, execution, storage and observability so additional applications can be onboarded without new servers.`,
    features: [
      'User registration and authentication',
      'Application deployment management',
      'Serverless function management',
      'AWS Lambda integration',
      'API Gateway configuration and management',
      'Application status monitoring',
      'Function execution logs',
      'Execution history',
      'Serverless resource monitoring',
      'Usage analytics dashboard',
      'Error and failure monitoring',
      'Admin management'
    ],
    modules: [
      'React Deployment Dashboard',
      'Node.js Orchestration API',
      'User Registration, Login and Role Control',
      'Application and Version Deployment Management',
      'AWS Lambda Function Creation and Updates',
      'API Gateway Route Configuration',
      'DynamoDB Table Provisioning',
      'CloudWatch Log and Metric Collection',
      'Application Status and Execution History',
      'Error and Failure Monitoring',
      'Usage Analytics Dashboard',
      'Admin Management Console'
    ],
    software: 'React, Node.js/Express, AWS SDK for JavaScript, AWS Lambda, Amazon API Gateway, Amazon DynamoDB, Amazon CloudWatch, IAM, Git, HTML5/CSS3 and JavaScript',
    hardware: 'Development PC or laptop with 8 GB RAM and internet access to an AWS account; no production servers required because compute is managed by the serverless provider',
    image: 'serverless-deployment',
    featured: 0,
    price: 3299,
    original: 5199
  },
  {
    code: 'CLOUD03',
    slug: 'cloud-infrastructure-monitoring-resource-management-cloud03',
    title: 'Cloud Infrastructure Monitoring & Resource Management System',
    technology: 'Python, AWS, Docker, Node.js, Cloud Monitoring APIs, React',
    short: 'A cloud monitoring platform tracking CPU, memory, storage, network and service health with charts, configurable thresholds and alert notifications.',
    abstract: `Cloud resources are elastic, but that elasticity makes visibility essential: an unnoticed spike in CPU or storage can degrade services or inflate costs. This project builds a cloud infrastructure monitoring and resource management system that collects performance data from servers, containers and managed services. Python agents and collectors use AWS CloudWatch and other monitoring APIs to sample CPU utilisation, memory usage, storage consumption, network traffic and service availability. Dockerised Node.js services normalise and store the readings, while a React dashboard displays live server health, resource utilisation charts and historical monitoring reports. Administrators configure per-resource thresholds; when a metric crosses its limit, the alert engine records the event and sends a notification. Historical data supports trend analysis and capacity planning. The project demonstrates metrics collection, time-series storage, threshold-based alerting, containerised services and a clear operational dashboard, all within the existing cloud computing project architecture.`,
    introduction: `Monitoring is the feedback loop of cloud operations. This project gathers CPU, memory, storage, network and availability data from cloud resources and presents it as live charts plus history. Configurable thresholds convert raw metrics into actionable alerts, so an administrator can react before a resource problem becomes an outage.`,
    problem: `Cloud dashboards from individual providers are fragmented, show metrics in isolation and rarely combine hosts, containers and services in one view. Without historical charts or configurable alerts, teams notice problems only after users complain, and capacity decisions are based on guesswork rather than measured utilisation.`,
    existing: `Organisations typically open several provider consoles, read current metric graphs and check logs manually. Thresholds may exist but notifications are scattered across email inboxes, and there is no consolidated report that correlates server health with storage growth or network spikes over a chosen period.`,
    proposed: `The proposed system deploys Python collectors and Docker containers that pull metrics from AWS CloudWatch and host-level agents. A Node.js ingestion service validates, timestamps and stores the readings; a React dashboard renders live status cards, utilisation gauges and historical line charts. Administrators define thresholds per resource and metric, and the alert service emits notifications when a reading breaches a limit or remains high for a configured interval. Historical monitoring reports aggregate uptime, peak utilisation and alert frequency. The design separates collection, ingestion, storage, alerting and presentation so more cloud services or providers can be added without changing the dashboard.`,
    features: [
      'Cloud resource monitoring',
      'CPU utilization tracking',
      'Memory usage monitoring',
      'Storage usage monitoring',
      'Network traffic analytics',
      'Server health monitoring',
      'Resource utilization charts',
      'Threshold configuration',
      'Alert notifications',
      'Historical monitoring reports',
      'Admin dashboard'
    ],
    modules: [
      'Python CloudWatch Metric Collectors',
      'Host and Docker Container Health Agents',
      'Node.js Metric Ingestion and Normalisation Service',
      'Time-Series Metric Storage',
      'CPU, Memory and Storage Tracking',
      'Network Traffic Analytics',
      'React Live Resource Dashboard',
      'Historical Utilisation Charts and Reports',
      'Configurable Per-Resource Thresholds',
      'Alert Detection and Notification Engine',
      'Service Availability Monitoring',
      'Administrator Dashboard'
    ],
    software: 'Python 3.10+, AWS SDK (boto3), Amazon CloudWatch, Docker, Node.js/Express, React, Chart.js or Recharts, SQLite/PostgreSQL or InfluxDB, HTML5/CSS3 and JavaScript',
    hardware: 'Development PC or laptop with 8 GB RAM; Docker runtime; an AWS account with CloudWatch access; optionally a small EC2 instance for continuous collection',
    image: 'infrastructure-monitoring',
    featured: 0,
    price: 3199,
    original: 4999
  },
  {
    code: 'CLOUD04',
    slug: 'cloud-backup-disaster-recovery-management-cloud04',
    title: 'Cloud-Based Backup & Disaster Recovery Management System',
    technology: 'Python, Node.js, AWS S3, Cloud Storage, React, MySQL',
    short: 'A backup and disaster recovery platform with scheduled file and database backups, cloud storage, status monitoring, restore points and recovery reports.',
    abstract: `Accidental deletion, ransomware and hardware failure can destroy important data in seconds. This project implements a cloud-based backup and disaster recovery management system that protects files and database information through automated, verifiable backups and controlled restores. Python backup workers run on a schedule, package selected files and MySQL database dumps, and upload them to AWS S3 cloud storage with timestamps and retention metadata. A Node.js API records every job in MySQL, exposes backup history and status, and coordinates restore operations when a user selects a recovery point. The React dashboard lets administrators configure schedules, monitor backup status, review storage consumption, track recovery points and generate backup reports. Failure alerts flag missed or corrupted backups, while restore workflows verify the selected snapshot before writing data back. The project demonstrates scheduling, cloud object storage, database dump handling, integrity checks, disaster recovery planning and an operational admin interface within the existing cloud catalogue.`,
    introduction: `A backup is only useful when it can be restored. This project combines scheduled file and database backups with a managed recovery workflow: jobs run automatically into AWS S3, their status is recorded, and administrators can choose a recovery point and restore it with visibility at every step.`,
    problem: `Manual backups are easy to forget and difficult to verify. When data is lost, teams often discover that the last copy is outdated, corrupt or stored on the same failing machine. There is no central history of what was backed up, no clear restore procedure and no alert when a scheduled job silently fails.`,
    existing: `Organisations copy files to external drives or ad-hoc cloud folders and export database dumps by hand. Retention is unclear, restore steps are undocumented and there is no monitoring of job success. Recovery is slow because the right backup must be found and validated manually under pressure.`,
    proposed: `The proposed system uses Python workers to create file archives and MySQL dumps on a configurable schedule, then upload encrypted copies to AWS S3 through a Node.js service. Each job writes a record with timestamp, size, status, checksum and retention details to MySQL. The React dashboard shows backup history, current status, storage usage, recovery points and backup failure alerts. To restore, an administrator selects a recovery point; the system verifies the stored checksum, downloads the snapshot and runs a guided restore for files or the database. Reports summarise job success rates and storage trends. Backup, storage, metadata and recovery are separated so new data sources can be added with minimal change.`,
    features: [
      'Automated backup scheduling',
      'Cloud file backup',
      'Database backup management',
      'Backup history',
      'Backup status monitoring',
      'Restore and recovery management',
      'Recovery point tracking',
      'Storage usage monitoring',
      'Backup failure alerts',
      'Admin dashboard',
      'Backup reports'
    ],
    modules: [
      'Python Scheduled Backup Workers',
      'File Archive Creation and Upload',
      'MySQL Database Dump Management',
      'AWS S3 Cloud Storage Integration',
      'Node.js Backup and Restore API',
      'MySQL Backup Metadata and History Store',
      'Backup Status and Integrity Verification',
      'Recovery Point Catalog and Selection',
      'Guided File and Database Restore Workflow',
      'Storage Usage Monitoring',
      'Backup Failure Alert Engine',
      'Admin Dashboard and Backup Reports'
    ],
    software: 'Python 3.10+, Node.js/Express, React, AWS SDK (boto3), Amazon S3, MySQL 8, mysqldump, cron/APScheduler, Chart.js or Recharts, HTML5/CSS3 and JavaScript',
    hardware: 'Development PC or laptop with 8 GB RAM; an AWS account with S3 storage; sufficient local or server storage for staging archives; MySQL database server for source data and metadata',
    image: 'backup-recovery',
    featured: 0,
    price: 3099,
    original: 4899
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
async function seedCloudProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [1]);
    if (category.length === 0 || category[0].slug !== 'java-projects') {
      throw new Error('Expected category id 1 to match the category used by the existing CLOUD01 project.');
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
        1, // Same category as the existing CLOUD01 row.
        'cloud-computing', // Authoritative domain (domain id 6).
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
    console.log(`\nCloud Computing seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('Cloud Computing seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedCloudProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedCloudProjects, projects };
