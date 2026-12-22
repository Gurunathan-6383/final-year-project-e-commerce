/**
 * Idempotent seed for exactly two additional Networking projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug/title that already exists, so the script can be re-run.
 *  - Uses the existing Networking domain (id 11, slug `networking`).
 *    Like the original NS01 row, these projects use category id 10; the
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
    (name) => name.startsWith(`card_image-network-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'NET02',
    slug: 'intelligent-network-traffic-monitoring-anomaly-detection-net02',
    title: 'Intelligent Network Traffic Monitoring & Anomaly Detection System',
    technology: 'Python, Wireshark, Flask, React, MySQL',
    short: 'A network monitoring system that analyses traffic, tracks bandwidth, identifies unusual patterns and reports anomalies through a real-time dashboard.',
    abstract: `Modern networks generate large volumes of traffic that are difficult to interpret with manual inspection alone. This project implements an intelligent network traffic monitoring and anomaly detection system that captures and analyses packets to report bandwidth consumption, traffic patterns and abnormal behaviour. Python processes capture data collected with Wireshark or compatible packet sources, extracting protocol distribution, source/destination information, packet rates and flow statistics. Statistical baselines and rule-based thresholds compare live measurements against normal behaviour so unusual spikes, scanning patterns or unexpected traffic volumes can be flagged as anomalies. A Flask API stores captures, metrics and alerts in MySQL and serves them to a React dashboard that presents live traffic charts, bandwidth usage, top talkers, anomaly alerts and historical monitoring reports. The system is designed for authorised networks and focuses on observability and reporting rather than intrusive intervention. It demonstrates packet analysis, traffic baselining, alert generation, time-series storage and a practical network operations interface.`,
    introduction: `Network administrators need to know what is happening on the wire before users report a problem. This system captures traffic, measures bandwidth and protocol patterns, compares current activity with a baseline and raises an alert when behaviour deviates. All readings and alerts are stored and visualised in a real-time dashboard.`,
    problem: `Manual packet capture analysis is time-consuming and only reveals problems after they have occurred. Bandwidth spikes and unusual flows often go unnoticed until performance degrades, and there is no structured history that shows how traffic changed over time. Without a baseline, distinguishing normal variation from suspicious behaviour is difficult.`,
    existing: `Networks commonly rely on router statistics or occasional Wireshark captures reviewed by hand. These provide snapshots rather than continuous monitoring, produce no automatic anomaly flags and keep no comparable record of traffic patterns. Alerts, when present, are usually narrow threshold notifications without supporting context.`,
    proposed: `The proposed system uses Python packet-processing modules and Wireshark-compatible capture sources to collect flow and protocol data at regular intervals. Metrics are normalised, stored in MySQL through a Flask API and compared with learned or configured baselines. When a metric exceeds its expected range, an anomaly record is created with timestamp, affected host and evidence. A React dashboard displays live bandwidth charts, protocol distribution, top talkers, recent anomalies and historical reports. Monitoring is restricted to networks the user is authorised to observe, and the system reports findings for administrator review rather than automatically blocking traffic. Separation of capture, analysis, storage and presentation allows additional detection rules to be added without rewriting the interface.`,
    features: [
      'Network traffic capture and analysis',
      'Bandwidth usage monitoring',
      'Protocol and flow statistics',
      'Unusual traffic pattern identification',
      'Anomaly detection using traffic baselines',
      'Real-time monitoring dashboard',
      'Top talker and host activity view',
      'Anomaly alert records with evidence',
      'Historical traffic reports',
      'Wireshark-compatible capture support',
      'MySQL metric and alert storage',
      'Authorised-network monitoring scope'
    ],
    modules: [
      'Packet Capture and Wireshark Integration',
      'Python Traffic Parsing and Feature Extraction',
      'Bandwidth and Protocol Statistics Calculation',
      'Traffic Baseline and Threshold Management',
      'Anomaly Detection and Alert Generation',
      'Flask REST Metrics and Alerts API',
      'MySQL Time-Series Metric Storage',
      'React Real-Time Monitoring Dashboard',
      'Top Talkers and Host Activity View',
      'Historical Traffic and Incident Reports',
      'Alert Review and Acknowledgement',
      'Authorisation and Access Control'
    ],
    software: 'Python 3.10+, Scapy or pyshark, Wireshark/tshark, Flask, React, MySQL 8, Chart.js or Recharts, pandas, HTML5/CSS3 and JavaScript',
    hardware: 'PC or laptop with 8 GB RAM and a network interface supporting promiscuous mode or an authorised capture point; no dedicated appliance required for a lab deployment',
    image: 'traffic-monitoring',
    featured: 0,
    price: 2999,
    original: 4699
  },
  {
    code: 'NET03',
    slug: 'automated-network-configuration-device-management-net03',
    title: 'Automated Network Configuration & Device Management System',
    technology: 'Python, SNMP, SSH, Flask, React, MySQL',
    short: 'A centralised platform that monitors routers, switches and network devices, tracks availability, manages configuration and raises alerts on device issues.',
    abstract: `Managing routers and switches through individual vendor interfaces is slow and error-prone, especially when a device becomes unreachable. This project delivers a centralised network device management platform that discovers and monitors authorised network equipment through SNMP and SSH. Python services poll devices for availability, interface status and health data, retrieve configuration snapshots over SSH and record everything in MySQL through a Flask API. A React console lists managed devices with real-time status, connectivity history, configuration information and stored backups. Administrators define thresholds and alert rules so the system raises notifications when a device goes offline, an interface changes state or a configuration poll fails. Historical records support availability reporting and troubleshooting. The project emphasises authorised access, credential protection and auditability while demonstrating SNMP polling, SSH automation, device inventory design, configuration backup and operational alerting.`,
    introduction: `Network devices need continuous visibility: is the router reachable, is a switch port down, and when did the configuration last change? This platform answers those questions from one console. It polls devices over SNMP, collects configuration through SSH, stores the results and alerts administrators when something changes or fails.`,
    problem: `Without a central tool, administrators log in to each device separately to check status or copy configuration. Outages are noticed late, configuration backups are forgotten and there is no consistent record of availability or changes. Manual processes also make it hard to prove what state a device was in before a failure.`,
    existing: `Organisations typically use vendor-specific utilities, manual SSH sessions and informal spreadsheets for device inventories. SNMP data may be viewed in isolated tools, configuration backups are stored ad hoc, and alerts depend on someone noticing a monitoring console or receiving a generic network notification.`,
    proposed: `The proposed system maintains a device inventory in MySQL and uses Python workers to poll each authorised device through SNMP for reachability and interface metrics, and through SSH for configuration retrieval. A Flask API exposes devices, status history, configuration snapshots and alerts to a React management console. Administrators add devices, define polling intervals and thresholds, view connectivity history and compare stored configurations. Alert rules detect offline devices, interface failures and failed configuration polls, producing notifications with relevant context. Credentials are stored securely and all access is restricted to authorised equipment. Separation of polling, storage, API and interface allows support for additional device types with minimal change.`,
    features: [
      'Centralised router, switch and device inventory',
      'SNMP-based device polling',
      'SSH configuration retrieval',
      'Device availability tracking',
      'Connectivity and interface status monitoring',
      'Configuration information and backup storage',
      'Threshold and alert rule configuration',
      'Device issue notifications',
      'Historical availability records',
      'React management console',
      'MySQL device and status storage',
      'Admin management of devices and alerts'
    ],
    modules: [
      'Device Inventory Registration and Grouping',
      'SNMP Polling Service for Health and Interfaces',
      'SSH Configuration Retrieval and Backup',
      'Device Reachability and Availability Tracking',
      'Connectivity History and Interface Status Storage',
      'Configuration Snapshot Comparison',
      'Alert Rule and Threshold Configuration',
      'Device Issue Notification Engine',
      'Flask REST Device Management API',
      'React Network Operations Console',
      'Availability and Device Reports',
      'Credential Protection and Authorised Access Control'
    ],
    software: 'Python 3.10+, pysnmp or easysnmp, Paramiko, Netmiko, Flask, React, MySQL 8, Chart.js or Recharts, HTML5/CSS3 and JavaScript',
    hardware: 'PC or laptop with 8 GB RAM and IP connectivity to authorised SNMP/SSH-enabled routers and switches; deployable on a local server or small cloud instance with MySQL available',
    image: 'device-management',
    featured: 0,
    price: 3199,
    original: 4999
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
async function seedNetworkingProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [10]);
    if (category.length === 0 || category[0].slug !== 'ns2-projects') {
      throw new Error('Expected category id 10 to match the category used by the existing NS01 project.');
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
        10, // Same category as the existing NS01 Networking row.
        'networking', // Authoritative domain (domain id 11).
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
    console.log(`\nNetworking seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('Networking seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedNetworkingProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedNetworkingProjects, projects };
