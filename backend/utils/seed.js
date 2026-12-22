const bcrypt = require('bcryptjs');
const pool = require('../config/db');
const { domainForProject } = require('./domains');
const { seedBlockchainProjects } = require('./seedBlockchainProjects');

const ADMIN_EMAIL = 'admin@s3przresearch.com';
const ADMIN_PASSWORD = 'admin123';

/** Idempotent admin seed. Safe to run on its own without touching projects. */
async function seedAdmin() {
  const salt = await bcrypt.genSalt(10);
  const adminHash = await bcrypt.hash(ADMIN_PASSWORD, salt);

  await pool.execute(`
    INSERT INTO admins (id, name, email, password, role, is_active)
    VALUES (1, 'S3 Administrator', ?, ?, 'superadmin', 1)
    ON DUPLICATE KEY UPDATE
      email = ?,
      password = ?,
      name = 'S3 Administrator',
      role = 'superadmin',
      is_active = 1
  `, [ADMIN_EMAIL, adminHash, ADMIN_EMAIL, adminHash]);

  console.log('✅ Admin account ready:', ADMIN_EMAIL);
}

async function seed() {
  console.log('🌱 Starting database sync and seed...');
  await seedAdmin();
  const salt = await bcrypt.genSalt(10);
  const studentHash = await bcrypt.hash('student123', salt);

  // Update or insert student
  await pool.execute(`
    INSERT INTO users (id, name, email, password, phone, college, department, graduation_year)
    VALUES (1, 'Arun Kumar', 'student@example.com', ?, '9876543210', 'Anna University', 'Computer Science & Engineering', 2025)
    ON DUPLICATE KEY UPDATE password = ?
  `, [studentHash, studentHash]);

  // Add more IEEE projects to cover all 14 categories
  const extraProjects = [
    {
      code: 'VLSI01',
      title: 'Design and FPGA Implementation of Low-Power 128-Bit AES Cryptographic Accelerator',
      category_id: 9, // VLSI
      tech: 'Verilog / Xilinx Vivado / ModelSim / Artix-7 FPGA',
      year: 2024,
      price: 2499.00,
      orig_price: 3999.00,
      short: 'Hardware-level pipelined architecture of Advanced Encryption Standard achieving 4.8 Gbps throughput with sub-milliwatt power consumption.',
      abstract: 'Data security in embedded IoT sensor endpoints demands hardware cryptographic accelerators with minimal silicon footprint and ultra-low dynamic power consumption. This IEEE paper presents an optimized 8-stage pipelined 128-bit AES architecture synthesized using Verilog HDL on Xilinx Artix-7 FPGA. SubByte transformations employ composite field S-box logic (GF(2^4)^2) reducing gate count by 32% compared to standard LUT implementations.',
      features: ['8-Stage Pipelined Datapath', 'Composite Field GF((2^4)^2) S-Box', 'Sub-150mW Dynamic Power Dissipation', '4.8 Gbps Cryptographic Throughput', 'Fully Synthesized on Vivado 2023.2'],
      modules: ['Key Expansion Logic Module', 'SubBytes & ShiftRows Transformation Block', 'MixColumns GF Multiplier', 'AddRoundKey Dynamic Stager', 'Top-Level Testbench Simulation'],
      soft: 'Xilinx Vivado 2023.2, ModelSim 2020, MATLAB HDL Coder',
      hard: 'Xilinx Artix-7 / Spartan-6 FPGA Board, USB JTAG Programmer, 16GB RAM PC'
    },
    {
      code: 'NS01',
      title: 'QoS-Aware Energy-Efficient Routing Protocol for Underwater Acoustic Sensor Networks (UASNs)',
      category_id: 10, // NS2
      tech: 'NS2 (Network Simulator 2.35) / TCL / AWK / C++',
      year: 2024,
      price: 2199.00,
      orig_price: 3499.00,
      short: 'Vector-based forwarding protocol mitigating acoustic propagation delays and oceanic node mobility in 3D underwater networks.',
      abstract: 'Underwater Acoustic Sensor Networks (UASNs) suffer from severe acoustic attenuation, limited bandwidth (sub-50 kHz), and long propagation latencies. This research introduces a depth-based void-avoidance forwarding protocol in NS2.35. Forwarding candidates are dynamically prioritized based on residual energy metrics and sound speed gradient calculations, eliminating acoustic packet collisions and boosting packet delivery ratios by 27%.',
      features: ['Underwater Acoustic Propagation Model', 'Void Area Detection & Detour Algorithm', 'Energy Consumption Profiler', 'Comprehensive Xgraph PDR & Latency Plots', 'Complete TCL Scripts & C++ Object Modifications'],
      modules: ['Acoustic Channel Propagation Agent', 'Depth & Energy Weighting Calculation', 'Neighbor Table Discovery Module', 'Void Routing Fallback Handler', 'Tracefile Analysis & Graph Script'],
      soft: 'Ubuntu 20.04 LTS / 22.04 LTS, Network Simulator NS-2.35, NAM Animator, Xgraph',
      hard: 'PC with 8GB RAM and minimum dual-core CPU'
    },
    {
      code: 'PHP01',
      title: 'Automated Smart College Campus ERP and Examination Hall Management System',
      category_id: 11, // PHP
      tech: 'PHP 8.2 / MySQL / Bootstrap 5 / JavaScript',
      year: 2024,
      price: 1899.00,
      orig_price: 2999.00,
      short: 'Complete academic administration portal featuring automated exam seating arrangement algorithms, student attendance tracking, and marks grade generation.',
      abstract: 'Academic institutions waste hundreds of administrative man-hours each semester manually allocating examination halls and generating student seating rosters while preventing cheating between students of identical branches. This web portal provides an automated graph-coloring algorithm to distribute students across multiple halls with zero seating conflicts. Also includes biometric attendance syncing and automated result publishing.',
      features: ['Automated conflict-free exam hall allocation', 'Student & Faculty RBAC portal', 'Dynamic hall ticket generation with QR code', 'Semester marks & internal assessment grade cards', 'Email & SMS notification integration'],
      modules: ['Admin Examination Controller', 'Hall Capacity & Seating Layout Matrix', 'Student Self-Service Portal', 'Faculty Marks & Attendance Entry', 'Analytics & Report Export (Excel/PDF)'],
      soft: 'XAMPP / WAMP Server, PHP 8.1+, MySQL, Apache, VS Code, Google Chrome',
      hard: 'Any standard PC or laptop with 4GB RAM'
    },
    {
      code: 'EEE01',
      title: 'Grid-Connected Solar PV System with Maximum Power Point Tracking (MPPT) Using Incremental Conductance',
      category_id: 12, // EEE
      tech: 'MATLAB Simulink / Power Electronics / Microchip DSPIC',
      year: 2024,
      price: 2399.00,
      orig_price: 3699.00,
      short: 'Simulink model of a 5kW grid-tied single-phase photovoltaic inverter with harmonic distortion below 3% under dynamic irradiance shifts.',
      abstract: 'Photovoltaic generation exhibits non-linear P-V and I-V characteristics that fluctuate with ambient temperature and solar irradiation. This IEEE EEE project implements an advanced Incremental Conductance (IncCond) MPPT algorithm in MATLAB Simulink. A high-efficiency DC-DC boost converter interfaces with a single-phase H-bridge inverter using bipolar Sinusoidal Pulse Width Modulation (SPWM) to synchronize seamlessly with 230V AC grid lines.',
      features: ['IncCond MPPT tracking speed < 0.05 seconds', 'Total Harmonic Distortion (THD) < 2.8%', 'Phase Locked Loop (PLL) Grid Synchronization', 'Comprehensive Scope Waveforms for Vpv, Ipv, Vgrid, Igrid', 'Detailed Simulink .slx model and subsystem blocks'],
      modules: ['Photovoltaic Array Solar Cell Model', 'DC-DC Boost Converter Stage', 'Incremental Conductance MPPT Controller', 'Single-Phase Full-Bridge SPWM Inverter', 'LC Filter & Grid Coupling Subsystem'],
      soft: 'MATLAB R2021a or later with Simscape Electrical Toolbox',
      hard: 'PC with 8GB RAM, Intel Core i5 or AMD Ryzen'
    },
    {
      code: 'MINI01',
      title: 'Smart Home Automation with Speech Recognition and Multi-Sensor Safety Warning',
      category_id: 14, // Mini Projects
      tech: 'Arduino Uno / Python Speech API / ESP8266 / Relay Module',
      year: 2024,
      price: 1499.00,
      orig_price: 2499.00,
      short: 'Voice-controlled appliances with MQ-2 gas leak detection, flame sensor alerts, and local web server dashboard.',
      abstract: 'Engineered as an affordable, high-impact mini-project for 2nd and 3rd year engineering students. It connects an Arduino Uno with an ESP8266 Wi-Fi module and a 4-channel optocoupled relay board to actuate AC electrical loads through desktop voice commands or an Android app. An MQ-2 sensor triggers an emergency buzzer and SMS alert if cooking gas leaks are detected.',
      features: ['Voice control for home appliances', 'Automatic Gas Leak and Fire Safety Alarm', 'Web and Bluetooth dual control mode', 'Easy-to-build breadboard circuit layout', 'Budget-friendly hardware components'],
      modules: ['Voice Recognition Processing Script', 'Microcontroller Command Decoder', 'Relay Switching Driver', 'Safety Sensor Telemetry & Buzzer Trigger'],
      soft: 'Arduino IDE, Python 3.9 (PyAudio, SpeechRecognition)',
      hard: 'Arduino Uno, ESP8266 Wi-Fi, 4-Channel 5V Relay, MQ-2 Gas Sensor, Flame Sensor, Buzzer'
    },
    {
      code: 'CLOUD01',
      title: 'Cloud-Based File Storage and Management System',
      category_id: 1, // Java Projects (domain assigned explicitly via domain_slug)
      domain_slug: 'cloud-computing',
      tech: 'Java / Spring Boot / AWS S3 SDK / MySQL / React / JWT',
      year: 2024,
      price: 2299.00,
      orig_price: 3699.00,
      short: 'A scalable, secure cloud storage platform featuring chunked uploads, deduplication, version history, role-based sharing and real-time activity auditing, built on Spring Boot and AWS S3.',
      abstract: 'Organizations and academic institutions generate vast volumes of unstructured data that must be stored, shared and governed efficiently. Conventional on-premises file servers are constrained by fixed capacity, geographic access limits and weak collaboration controls. This project presents a cloud-native file storage and management system that leverages object storage (AWS S3), a Spring Boot REST API and a responsive React web client. Files are encrypted in transit and at rest, split into fixed-size chunks for efficient re-uploads, and deduplicated using SHA-256 content fingerprints. A fine-grained role-based access control layer governs upload, download, sharing and deletion operations, while a complete audit trail records every user action. The system supports version history, expiring public share links and storage analytics, delivering a cost-effective and secure alternative to legacy file servers.',
      introduction: 'Cloud storage has become the backbone of modern data management, enabling users to access files from any device and location. However, generic consumer cloud drives lack the administrative controls, auditability and integration capabilities required by enterprises and research institutions. This project bridges that gap by implementing a purpose-built file storage and management platform with a clean separation between the storage layer, application layer and presentation layer.',
      problem_statement: 'Existing file-sharing solutions either rely on physical servers with limited scalability and no remote collaboration, or on public cloud drives that offer minimal administrative oversight. Key challenges include uncontrolled duplicate storage consuming quotas, absence of file version recovery, weak access control over sensitive documents, and no traceability when files are modified or shared. A unified, secure and auditable cloud storage system is needed to address these gaps.',
      existing_system: 'Current approaches use network-attached storage (NAS) or consumer file-sharing services. NAS devices require capital expenditure, maintenance and on-site access. Consumer cloud drives provide convenience but lack role-based permissions, detailed audit logs and deduplication. In both cases, recovering an earlier version of a file or identifying who accessed a document is difficult or impossible.',
      proposed_system: 'The proposed system is a three-tier cloud application. The frontend is a React single-page application. The backend is a stateless Spring Boot REST API handling authentication (JWT), file metadata, access policies and audit events. Object storage is delegated to AWS S3 (with a local MinIO fallback for development). Uploads are streamed in 5 MB chunks; each chunk is hashed with SHA-256 so identical content is stored only once. Files are versioned, and users can generate time-limited signed URLs for external sharing. An admin console exposes storage utilization dashboards and complete access logs.',
      features: ['Resumable multipart uploads with SHA-256 deduplication', 'End-to-end TLS encryption and server-side encryption at rest', 'Fine-grained role-based access control (Admin, Faculty, Student, Guest)', 'File version history with one-click restore', 'Expiring, password-protected public share links', 'Real-time storage analytics and complete audit trail', 'Responsive React UI with drag-and-drop upload'],
      modules: ['User Authentication & Role Management (JWT, RBAC)', 'Secure Chunked File Upload & Resumable Transfer', 'Content Deduplication Engine (SHA-256 fingerprinting)', 'Object Storage Abstraction Layer (AWS S3 / MinIO)', 'File Versioning & Recovery Manager', 'Share Link Generator with Expiry & Permissions', 'Audit Logging & Storage Analytics Dashboard'],
      soft: 'Operating System: Windows 10/11 or Ubuntu 20.04+; Backend: Java 17 LTS, Spring Boot 3.2, Spring Security, Spring Data JPA; Storage: AWS SDK v2 / MinIO; Database: MySQL 8.0; Frontend: React 18, Vite, Tailwind CSS; Tools: IntelliJ IDEA / VS Code, Postman, Docker',
      hard: 'Processor: Intel Core i5 / AMD Ryzen 5 or higher; RAM: 8 GB minimum (16 GB recommended); Storage: 20 GB free disk space; Network: Broadband internet connection for AWS S3 integration',
      paper: '/uploads/papers/IEEE_2024_CLOUD01_Cloud_File_Storage.pdf'
    },
    {
      code: 'DS01',
      title: 'Student Performance Prediction and Analysis Using Machine Learning',
      category_id: 2, // Python Projects (domain assigned explicitly via domain_slug)
      domain_slug: 'data-science',
      tech: 'Python / Pandas / Scikit-learn / XGBoost / SHAP / Streamlit / MySQL',
      year: 2024,
      price: 2199.00,
      orig_price: 3499.00,
      short: 'An analytical dashboard that predicts student academic outcomes from attendance, assessment and demographic features using ensemble machine learning, with interpretable insights and early-risk alerts.',
      abstract: 'Early identification of students at risk of academic failure enables timely intervention and improved retention rates. This project presents a data science pipeline that collects, cleans and analyses historical student records to build a predictive model of final-semester performance. Several supervised learning algorithms—linear regression, random forest, gradient boosting and XGBoost—are trained and compared using cross-validation and standard regression metrics (MAE, RMSE, R²). Feature engineering captures attendance percentage, internal assessment scores, study-hours estimates and prior-semester GPA. SHAP values provide model interpretability, allowing educators to understand which factors most influence performance. The result is deployed as an interactive Streamlit dashboard that generates risk scores, visualises trends and recommends targeted interventions.',
      introduction: 'Educational institutions accumulate large volumes of student data, yet this information is rarely converted into actionable insight. Traditional monitoring relies on manually scanning marksheets after results are published, leaving little time for remedial action. Data science and machine learning enable a proactive approach by predicting performance before final examinations.',
      problem_statement: 'Academic advisors currently lack an automated, objective method to flag students likely to underperform. Manual review is time-consuming, subjective and often too late. There is a need for a reliable predictive model that processes multidimensional student data and explains its reasoning in terms educators can trust.',
      existing_system: 'Institutions rely on spreadsheets and manual threshold rules (for example, flagging attendance below 75%). Such rules ignore interactions between variables and produce high false-alert rates. Simple average-based predictions fail to capture nonlinear relationships between study habits, prior performance and final outcomes.',
      proposed_system: 'We propose an end-to-end analytical application. Raw records are ingested with Pandas, subjected to missing-value imputation and outlier treatment, and normalised. Categorical attributes are encoded and numeric features scaled. Four regression models are trained with k-fold cross-validation and tuned via grid search; the best-performing ensemble is selected. SHAP explainability is layered on top, and the final model is served through a Streamlit web dashboard. Educators can filter by department and semester, view predicted scores, and export a ranked list of at-risk students.',
      features: ['Comparative evaluation of four regression algorithms with cross-validation', 'SHAP-based explainability for every individual prediction', 'Interactive filters by department, semester and demographic segment', 'Automated early-risk classification with configurable thresholds', 'Exportable CSV/PDF reports for academic counselors', 'Clean, modular pipeline with reusable preprocessing components', 'Deployable as a local web app or cloud-hosted Streamlit service'],
      modules: ['Student Data Ingestion & Privacy Handling', 'Data Cleaning, Imputation & Outlier Treatment', 'Exploratory Data Analysis & Visualisation', 'Feature Engineering & Selection', 'Multi-Model Training, Tuning & Cross-Validation', 'Model Interpretability with SHAP Values', 'Streamlit Prediction Dashboard & Risk Alert Export'],
      soft: 'Operating System: Windows 10/11, Ubuntu 20.04+ or macOS; Language: Python 3.10+; Libraries: Pandas, NumPy, Scikit-Learn, XGBoost, Matplotlib, Seaborn, SHAP; Dashboard: Streamlit; Database: MySQL / SQLite / CSV; IDE: Jupyter Notebook, VS Code or PyCharm',
      hard: 'Processor: Intel Core i5 / AMD Ryzen 5 or higher; RAM: 8 GB (16 GB recommended for larger datasets); Storage: 10 GB free space; Internet: Required only for initial package installation',
      paper: '/uploads/papers/IEEE_2024_DS01_Student_Performance_Prediction.pdf'
    },
    {
      code: 'NS301',
      title: 'Performance Analysis of Network Traffic Using NS3 Simulator',
      category_id: 15, // NS3 Projects
      domain_slug: 'networking',
      tech: 'NS3 / C++ / Python / Linux',
      year: 2024,
      price: 2199.00,
      orig_price: 3499.00,
      short: 'A network simulation project that analyzes network traffic, packet delivery ratio, throughput, latency, and packet loss using the NS3 network simulator.',
      abstract: 'Evaluating the behaviour of a computer network under realistic traffic loads is essential before any physical deployment, yet building a laboratory testbed is expensive, difficult to reproduce and hard to scale. This project presents a complete discrete-event simulation and analysis framework built on the NS3 network simulator. Parameterised network topologies are described in C++, traffic sources generate constant-bit-rate and bursty UDP/TCP flows, and NS3 trace sinks capture per-packet events during each run. A Python analysis pipeline then processes the trace files to compute the key quality-of-service metrics: packet delivery ratio, aggregate and per-flow throughput, average and percentile end-to-end latency, jitter, and packet loss. Multiple scenarios varying node density, link bandwidth, queue size and routing protocol are executed and compared, with matplotlib graphs and a consolidated report generated automatically. The framework is reproducible, modular and extendable, making it suitable for academic research and final-year engineering projects in computer networking.',
      introduction: 'Network traffic analysis measures how data flows through a network and quantifies the quality of service delivered to applications. Metrics such as packet delivery ratio, throughput, latency and packet loss determine whether a protocol or topology is fit for purpose. The NS3 discrete-event simulator allows these characteristics to be studied safely and repeatedly in software. This project builds such a simulation environment and pairs it with an automated analytics pipeline, so that different network designs can be compared using measured evidence rather than assumption.',
      problem_statement: 'Physical network testbeds require costly hardware, occupy significant space and cannot easily reproduce identical conditions across experiments. Proprietary or closed simulators limit visibility into protocol internals and offer little control over low-level parameters. Manual analysis of raw trace files is slow and error-prone, and small changes in topology or traffic often invalidate earlier results. There is a need for an open, scriptable and repeatable simulation framework that generates traffic, captures packet-level events and automatically derives standard performance metrics for comparison.',
      existing_system: 'Traditionally, network performance is assessed either on physical laboratory equipment or with basic packet tools such as ping and iperf. Physical setups are constrained by fixed device counts and are expensive to scale, while simple tools provide only coarse measurements and cannot model routing behaviour or congestion under controlled failure conditions. Existing simulator scripts are frequently hard-coded to a single scenario and produce raw logs without a structured analysis step.',
      proposed_system: 'The proposed system is a two-stage pipeline. In the simulation stage, C++ scenario scripts built on the NS3 API define nodes, channels, MAC and IP layers, routing protocols and application traffic patterns; trace helpers emit detailed per-packet logs in NS3 trace and PCAP formats. In the analysis stage, Python scripts parse these traces and compute packet delivery ratio, throughput, end-to-end delay, jitter and packet loss, aggregating results across repeated runs with configurable seeds. A scenario runner varies parameters such as node count, data rate and queue size, and a reporting module produces comparative tables and graphs. Objectives include: (1) model realistic network topologies in NS3, (2) generate controlled traffic and capture packet-level traces, (3) compute and visualise core QoS metrics, and (4) compare protocol and topology configurations objectively.',
      features: ['Packet Delivery Ratio (PDR) measurement across scenarios', 'Aggregate and per-flow throughput / goodput analysis', 'End-to-end delay and jitter profiling', 'Packet loss quantification with queue-drop tracking', 'Multiple topologies including LAN, MANET and mesh', 'C++ NS3 scenario scripts with Python trace analytics', 'Parameterised, repeatable runs with configurable random seeds', 'Automated comparative graphs and consolidated reports'],
      modules: ['Network Topology & Node Configuration Module', 'Traffic Generator & Application Layer (CBR / UDP / TCP)', 'Routing & MAC Protocol Configuration Module', 'Trace Capture & PCAP Logging Subsystem', 'Performance Metrics Computation Engine (PDR, Throughput, Delay, Loss)', 'Python Statistical Analysis & Graph Plotting', 'Scenario Runner, Comparison & Report Generation'],
      soft: 'Operating System: Ubuntu 20.04 / 22.04 LTS Linux (WSL2 supported on Windows); Simulator: NS-3.35 or NS-3.36; Languages: C++ (scenario and protocol scripts), Python 3.8+ (analysis with pandas, NumPy, matplotlib); Tools: CMake / waf build system, Gnuplot, Wireshark, Visual Studio Code, Git',
      hard: 'Processor: Intel Core i5 / AMD Ryzen 5 or higher; RAM: 8 GB minimum (16 GB recommended for large topologies); Storage: 20 GB free disk space; Network: local machine or WSL2 environment for running NS3 simulations',
      paper: '/uploads/papers/IEEE_2024_NS301_Network_Traffic_Analysis.pdf'
    }
  ];

  for (const p of extraProjects) {
    const slug = `${p.title.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/(^-|-$)+/g, '')}-${p.code.toLowerCase()}`;
    await pool.execute(`
      INSERT INTO projects (
        project_code, title, slug, category_id, domain_slug, technology, ieee_year,
        price, original_price, short_description, abstract, introduction,
        problem_statement, existing_system, proposed_system, modules,
        key_features, software_requirements, hardware_requirements,
        demo_video_url, base_paper_url, is_featured, is_active
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 1, 1)
      ON DUPLICATE KEY UPDATE
        title = ?, price = ?, domain_slug = COALESCE(domain_slug, VALUES(domain_slug))
    `, [
      p.code, p.title, slug, p.category_id,
      p.domain_slug || domainForProject({ project_code: p.code, category_id: p.category_id }),
      p.tech, p.year,
      p.price, p.orig_price, p.short, p.abstract,
      p.introduction || null, p.problem_statement || null,
      p.existing_system || null, p.proposed_system || null,
      JSON.stringify(p.modules), JSON.stringify(p.features),
      p.soft, p.hard, 'https://www.youtube.com/watch?v=dQw4w9WgXcQ',
      p.paper || null,
      p.title, p.price
    ]);
  }

  // Creates the Blockchain Technology category/projects idempotently and
  // archives the old purchased MINI01 row without touching its order history.
  await seedBlockchainProjects();

  console.log('✅ Database sync and seeding complete!');
}

if (require.main === module) {
  const run = process.argv.includes('--admin-only') ? seedAdmin() : seed();
  run
    .then(() => process.exit(0))
    .catch((err) => {
      console.error('Seed error:', err);
      process.exit(1);
    });
}

module.exports = { seed, seedAdmin, ADMIN_EMAIL };
