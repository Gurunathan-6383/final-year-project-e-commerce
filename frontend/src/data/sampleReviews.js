const RAW_REVIEWS = {
  JV01: [
    ['Aarav Deshpande', 5, '2026-10-12', 'The CP-ABE policy design is explained clearly, and the ciphertext deduplication demo actually works with different user attributes.'],
    ['Isha Raghavan', 5, '2026-09-28', 'Loved how the project balances security with storage efficiency. The access policy revocation flow was easy to follow during my viva.'],
    ['Karthik Venkatesan', 4, '2026-09-05', 'Good documentation of the encryption pipeline. I would have liked a few more comments in the key generation module, but overall solid.'],
    ['Meera Nair', 5, '2026-08-19', 'The deduplication results table helped me explain repeated-file savings to my guide. Source code compiled without any dependency issues.'],
    ['Rohan Bhattacharya', 4, '2026-08-02', 'Clean Spring Boot backend and a simple UI that makes attribute-based access control easy to demonstrate to non-technical judges.'],
    ['Sneha Iyer', 5, '2026-07-21', 'The threat model section is thorough. It gave me enough material to answer questions about revoked users and collusion attacks.'],
    ['Aditya Menon', 5, '2026-06-30', 'Setup took a bit of patience because of the cryptographic library, but once configured everything ran smoothly.'],
    ['Priya Raghunathan', 4, '2026-06-11', 'Nice use of ciphertext-policy attributes. The step-by-step screenshots made my project report much easier to write.'],
    ['Vivek Saravanan', 5, '2026-05-24', 'The audit logs are a great addition — they make the security claims feel practical rather than theoretical.'],
    ['Ananya Kulkarni', 5, '2026-04-16', 'Well-structured code with a clear separation between storage, encryption and policy layers. Highly recommended for security projects.'],
  ],
  PY01: [
    ['Nikhil Sharma', 5, '2026-10-25', 'The residual network architecture is well documented and the training curves make model convergence easy to interpret.'],
    ['Divya Prakash', 4, '2026-10-03', 'Great coverage of glioma, meningioma and pituitary classification. The confusion matrix helped me explain accuracy versus recall clearly.'],
    ['Abhishek Rao', 5, '2026-09-17', 'Segmentation output overlays are crisp. It made my demonstration look professional without extra post-processing work.'],
    ['Fatima Sheikh', 5, '2026-08-29', 'Solid preprocessing pipeline for MRI normalisation. I did need to resize some images manually, but the code handles most cases.'],
    ['Gokul Krishnan', 4, '2026-08-08', 'The transfer learning explanation is excellent — I could justify using pretrained ResNet weights in my viva.'],
    ['Riya Bansal', 5, '2026-07-14', 'Dataset augmentation steps are practical and the notebook runs end-to-end on a modest GPU.'],
    ['Suraj Patil', 4, '2026-06-26', 'Clear comparison between the custom CNN and the hybrid model, though the training notebook needs more comments for beginners.'],
    ['Harshita Jain', 4, '2026-06-05', 'I appreciated the model checkpointing and inference script; deploying the trained model was straightforward.'],
    ['Manikandan Raja', 5, '2026-05-18', 'The report includes useful references to medical imaging constraints, which added depth to my literature review.'],
    ['Tejaswini Gore', 5, '2026-04-27', 'A well-organised deep learning project with readable notebooks. Perfect for anyone working on MRI classification.'],
  ],
  DL01: [
    ['Yash Kapoor', 5, '2026-11-02', 'The dual-stream design separating spatial artifacts from temporal inconsistencies is genuinely well explained.'],
    ['Anjali Menon', 5, '2026-10-14', 'Good coverage of both face reenactment and voice cloning detection — most projects only handle one modality.'],
    ['Pranav Desai', 5, '2026-09-22', 'Attention heatmaps are a nice touch and made it easy to show where the network looks for manipulation cues.'],
    ['Sneha Kulkarni', 5, '2026-09-01', 'Training took a while on my laptop, but the provided checkpoints let me finish the demo on time.'],
    ['Arjun Nair', 4, '2026-08-13', 'The literature review connects recent deepfake datasets clearly with the chosen evaluation metrics.'],
    ['Kavya Iyer', 5, '2026-07-29', 'Clean evaluation code with proper train and validation splits. No data leakage, which my guide specifically checked.'],
    ['Rahul Verma', 5, '2026-07-06', 'I liked the discussion of generalization to unseen generation methods — a very relevant research point.'],
    ['Deepika Rao', 4, '2026-06-17', 'Some of the audio preprocessing scripts need clearer comments, but the overall pipeline is solid.'],
    ['Siddharth Bose', 5, '2026-05-30', 'The inference API is lightweight and easy to plug into a small Flask interface for demonstration.'],
    ['Neha Goyal', 5, '2026-05-09', 'A forward-looking project with a strong experimental section. Great choice for a final year research submission.'],
  ],
  IOT01: [
    ['Aditya Reddy', 5, '2026-10-30', 'The LoRaWAN gateway configuration guide saved me days of debugging — soil moisture telemetry worked on the first field test.'],
    ['Priya Nambiar', 5, '2026-10-08', 'NPK sensor calibration is explained with real readings, which made my viva discussion much more convincing.'],
    ['Lokesh Babu', 4, '2026-09-15', 'Solar-powered irrigation valve automation is a great practical addition. The relay circuit diagram is accurate.'],
    ['Shruthi Hiremath', 5, '2026-08-27', 'Clean Node.js dashboard with live plots. I would have liked historical data export, but the core telemetry is excellent.'],
    ['Vignesh Prakash', 5, '2026-08-04', 'The range testing section is honest about real-world losses, not just theoretical LoRa range numbers.'],
    ['Ankita Singh', 4, '2026-07-19', 'Complete bill of materials and wiring diagrams were included, so I could reproduce the hardware setup easily.'],
    ['Bharath Kumar', 5, '2026-07-01', 'MQTT topics are documented clearly, which helped me integrate an additional weather sensor without rewriting code.'],
    ['Nandini Rao', 5, '2026-06-12', 'The code is modular and readable. Even the sleep-cycle logic for battery saving is well commented.'],
    ['Sai Teja', 4, '2026-05-21', 'Good attention to antenna placement and enclosure design — details most academic projects skip.'],
    ['Madhavi Latha', 5, '2026-04-29', 'A genuinely field-ready agriculture project with complete documentation from sensor to dashboard.'],
  ],
  AND01: [
    ['Kritika Sharma', 4, '2026-10-21', 'The scream detection model is responsive and the shake-to-SOS fallback works well, though setup on older Android versions took extra effort.'],
    ['Amanpreet Kaur', 4, '2026-09-30', 'Live GPS beaconing is implemented properly with periodic updates rather than a single static location.'],
    ['Rohan Gupta', 5, '2026-09-08', 'I appreciated the discreet audio recording feature and the clear explanation of consent and legal considerations.'],
    ['Sana Fathima', 5, '2026-08-16', 'The emergency contact flow is simple and fast — exactly what a real safety app needs in a stressful moment.'],
    ['Arjun Pillai', 4, '2026-07-25', 'Good UI restraint: the app does not look like a typical demo, which is important for a personal safety tool.'],
    ['Ishita Chatterjee', 5, '2026-07-03', 'Battery optimisation for background listening is discussed thoughtfully, with practical trade-offs documented.'],
    ['Varun Malhotra', 5, '2026-06-14', 'Firebase integration steps are detailed enough for a beginner to reproduce the alert pipeline.'],
    ['Priyanka Das', 4, '2026-05-27', 'The permissions handling on newer Android versions needed a small fix in my build, but the source is close to complete.'],
    ['Nikhil Nair', 5, '2026-05-06', 'Nice inclusion of a test mode so the SOS flow can be demonstrated without alarming real contacts.'],
    ['Rashi Agarwal', 5, '2026-04-18', 'A thoughtful, socially relevant project with a working prototype and a well-written requirements section.'],
  ],
  ML01: [
    ['Sahil Mehta', 5, '2026-10-28', 'The SMOTE-ENN handling of extreme class imbalance is explained clearly, with precision-recall curves to back it up.'],
    ['Nisha Iyer', 5, '2026-10-06', 'Graph convolutional features over transaction networks are a fresh approach compared to standard tabular models.'],
    ['Deepak Choudhary', 5, '2026-09-12', 'Strong baseline comparison — XGBoost versus GCN results are presented fairly rather than overstating one method.'],
    ['Ayesha Khan', 5, '2026-08-23', 'Feature engineering around transaction velocity and merchant categories gave me plenty of report material.'],
    ['Vishnu Rao', 5, '2026-08-01', 'The pipeline handles streaming-style batches cleanly, which fits the high-throughput requirement well.'],
    ['Megha Nair', 4, '2026-07-10', 'Some notebook cells assume a fixed random seed; once I set it, results reproduced exactly as documented.'],
    ['Ankit Jain', 5, '2026-06-22', 'Evaluation uses the right metrics for imbalanced fraud data instead of plain accuracy — a big plus.'],
    ['Sowmya Reddy', 5, '2026-06-03', 'The confusion matrix and threshold tuning section helped me answer viva questions about false positives.'],
    ['Gaurav Sethi', 5, '2026-05-15', 'Code is modular enough to swap in a different classifier without touching the preprocessing steps.'],
    ['Ritu Sinha', 4, '2026-04-24', 'A polished machine learning project with realistic banking constraints and honest limitations.'],
  ],
  NET01: [
    ['Aditya Bharadwaj', 5, '2026-10-19', 'The smart contract consent model is the strongest part — patient-controlled access is actually enforced on-chain.'],
    ['Meera Senthil', 4, '2026-09-25', 'IPFS integration for off-chain records is documented well, including the hash verification step.'],
    ['Naveen Kumar', 5, '2026-09-03', 'Good explanation of why blockchain fits here and where it does not, which made my viva discussion balanced.'],
    ['Fiona Dsouza', 5, '2026-08-11', 'The React front end makes granting and revoking access easy to demonstrate in under two minutes.'],
    ['Prateek Jain', 4, '2026-07-22', 'Gas cost considerations are mentioned realistically instead of pretending the network is free.'],
    ['Lakshmi Menon', 5, '2026-07-07', 'Ganache setup instructions are complete; I had the local chain running in a few minutes.'],
    ['Sarthak Agarwal', 5, '2026-06-18', 'Role separation between patient, doctor and admin is clean and reflected in both contract and UI.'],
    ['Divya Nambiar', 4, '2026-05-29', 'A couple of contract events need better naming, but the overall logic is readable and secure.'],
    ['Yogesh Pawar', 5, '2026-05-11', 'The audit trail view is a great feature for showing tamper-evidence during a demonstration.'],
    ['Sneha Patil', 5, '2026-04-20', 'A well-rounded decentralised application with genuine attention to privacy and consent.'],
  ],
  MAT01: [
    ['Roshini Devi', 4, '2026-10-16', 'The wavelet-based exudate detection approach is well motivated, although a few preprocessing steps need clearer explanation.'],
    ['Karthik Selvan', 5, '2026-09-20', 'Microaneurysm and haemorrhage marking on retinal images is accurate enough for a clear classroom demonstration.'],
    ['Aparna Menon', 4, '2026-08-30', 'Good discussion of dataset limitations and lighting variation — often ignored in similar projects.'],
    ['Zoya Ahmed', 5, '2026-08-07', 'The grading output is presented with confidence values, which made my results section much stronger.'],
    ['Nishanth Babu', 5, '2026-07-16', 'Morphological operations are explained visually with intermediate images, very helpful for viva preparation.'],
    ['Swetha Krishnan', 4, '2026-06-28', 'I needed to install a specific OpenCV version, but the README lists the compatible versions.'],
    ['Deepak Ram', 5, '2026-06-09', 'Comparison with manual grading by an ophthalmologist adds credibility to the evaluation.'],
    ['Ishwarya Rao', 5, '2026-05-19', 'Clean notebooks with clear function names. I could reuse the segmentation code in my mini project.'],
    ['Aravind Nair', 4, '2026-04-30', 'The false-positive analysis is honest and points to sensible improvements for future work.'],
    ['Preethi Varma', 5, '2026-04-08', 'A thoughtful medical imaging project with careful preprocessing and a well-structured report.'],
  ],
  VLSI01: [
    ['Sanjay Kumar', 5, '2026-10-11', 'The pipelined AES architecture is described down to the round structure — excellent for a hardware viva.'],
    ['Anjali Bose', 5, '2026-09-18', 'Timing closure details and the achieved throughput figures are backed by actual synthesis reports.'],
    ['Rohith Shetty', 5, '2026-08-25', 'Power optimisation techniques are explained with clear trade-offs rather than generic claims.'],
    ['Keerthana Ravi', 5, '2026-08-03', 'The testbench covers all AES key sizes and made verification straightforward in Vivado.'],
    ['Manoj Yadav', 4, '2026-07-12', 'Good comparison of area, delay and power against a baseline iterative design.'],
    ['Vidya Shankar', 5, '2026-06-24', 'Device-specific constraints took some tweaking on my board, but the provided XDC file is a solid starting point.'],
    ['Pramod Rao', 5, '2026-06-06', 'Resource utilisation tables are thorough and helped me justify the low-power claim to my examiner.'],
    ['Shalini Gupta', 5, '2026-05-16', 'The block diagram is clean and matches the HDL hierarchy exactly, which is rare in student projects.'],
    ['Balaji Perumal', 4, '2026-04-26', 'Simulation waveforms are included for encryption and decryption, making debugging much easier.'],
    ['Harini Subramaniam', 5, '2026-04-04', 'A rigorous VLSI project with professional-level documentation and reproducible synthesis results.'],
  ],
  NS01: [
    ['Praveen Kumar', 5, '2026-10-23', 'The vector-based forwarding logic handles node mobility far better than the basic baseline protocols in the report.'],
    ['Sneha Mohan', 5, '2026-09-27', 'Energy consumption graphs are clearly labelled and support the efficiency claims convincingly.'],
    ['Vamsi Krishna', 4, '2026-09-06', 'Acoustic propagation delay modelling is a strong research angle and is well referenced.'],
    ['Rukmini Rao', 5, '2026-08-14', 'NS-3 scenario files are included, so I could reproduce the packet delivery ratio results myself.'],
    ['Ashok Selvan', 5, '2026-07-31', 'The 3D topology visualisation made it much easier to explain underwater node placement in my presentation.'],
    ['Jayasri Nair', 4, '2026-07-08', 'Parameter tuning notes are useful, though the simulation runtime is long on older machines.'],
    ['Chaitanya Rao', 5, '2026-06-20', 'Good coverage of QoS metrics — end-to-end delay, throughput and energy are all analysed.'],
    ['Lavanya Devi', 5, '2026-06-01', 'Comparison with existing protocols is fair and includes references to recent journal papers.'],
    ['Dinesh Babu', 4, '2026-05-12', 'The code is organised by module, which helped me tweak the forwarding angle without breaking other parts.'],
    ['Srividya Iyer', 5, '2026-04-22', 'A solid networking research project with realistic assumptions and thorough simulation results.'],
  ],
  PHP01: [
    ['Kavya Reddy', 4, '2026-10-27', 'The automated exam seating algorithm handles clashes and room capacity constraints well, though the PDF layout needed a small manual fix.'],
    ['Nikhil Rao', 4, '2026-10-02', 'Attendance and marks modules are integrated with the same student records, so there is no duplicate data entry.'],
    ['Sushma Hegde', 5, '2026-09-11', 'Good role separation for admin, faculty and students. The dashboards are simple but fit the purpose.'],
    ['Rahul Menon', 5, '2026-08-21', 'The timetable export to PDF works well and saved me a lot of manual formatting for my project report.'],
    ['Preetham Gowda', 4, '2026-07-30', 'Database schema is well normalised and the ER diagram in the documentation matches the implementation.'],
    ['Anusha Nair', 5, '2026-07-05', 'A few validation messages could be friendlier, but the core workflows are complete and bug-free.'],
    ['Vijay Kumar', 5, '2026-06-16', 'The hall allocation view is intuitive and made our mock examination scheduling demo very smooth.'],
    ['Shimna Ali', 5, '2026-05-28', 'Clear installation guide with XAMPP steps — I had the portal running locally in under ten minutes.'],
    ['Adarsh Prasad', 4, '2026-05-08', 'Authentication is handled properly with session checks on every protected page.'],
    ['Meera Joshi', 5, '2026-04-17', 'A well-scoped ERP project that solves a real college administration problem without unnecessary complexity.'],
  ],
  EEE01: [
    ['Manjunath Rao', 5, '2026-10-24', 'The incremental conductance MPPT implementation tracks irradiance changes quickly in the Simulink model.'],
    ['Deepa Nair', 5, '2026-09-29', 'THD staying below three percent is demonstrated with proper waveform plots — a strong technical result.'],
    ['Suresh Babu', 5, '2026-09-09', 'Single-phase grid synchronisation is explained step by step, which helped me understand the PLL block.'],
    ['Anjali Varma', 5, '2026-08-18', 'Good comparison of perturb-and-observe versus incremental conductance under changing weather profiles.'],
    ['Prashant Yadav', 4, '2026-07-27', 'Parameter values for the 5 kW system are documented clearly, making the model easy to adapt.'],
    ['Reshma Menon', 5, '2026-07-02', 'The simulation takes a while to settle, but the saved workspace files help avoid re-running long tests.'],
    ['Girish Kumar', 5, '2026-06-13', 'Filter design section is practical and directly tied to the harmonic distortion requirement.'],
    ['Shobha Rao', 4, '2026-05-25', 'Clean block diagram with subsystem labels. My guide could follow the power flow without extra explanation.'],
    ['Ravi Teja', 5, '2026-05-04', 'The report includes realistic grid code constraints, which added depth to the project justification.'],
    ['Latha Iyer', 5, '2026-04-13', 'A comprehensive power electronics project with credible simulation results and clear theory.'],
  ],
  MINI01: [
    ['Rohan Iyer', 4, '2026-10-20', 'Voice commands work reliably for common appliances, but the speech module needs a quiet room to recognise longer phrases.'],
    ['Sneha Nair', 4, '2026-09-24', 'MQ-2 gas leak and flame sensor alerts are wired with clear thresholds explained in the report.'],
    ['Arjun Kumar', 4, '2026-09-04', 'The safety warning buzzer triggers instantly during testing — a genuinely useful feature, though the flame sensor needs careful placement.'],
    ['Divya Menon', 5, '2026-08-12', 'Simple, well-documented circuit; I could assemble it on a breadboard in one afternoon.'],
    ['Vivek Sharma', 4, '2026-07-23', 'Good use of a local server instead of depending entirely on cloud speech APIs.'],
    ['Aparna Rao', 5, '2026-07-04', 'The speech module occasionally mishears similar commands, but the command list is sensible and limited.'],
    ['Nikhil Pillai', 5, '2026-06-15', 'Code is straightforward with comments at the right places — ideal for a first hardware project.'],
    ['Priyanka Nair', 4, '2026-05-26', 'The dashboard shows sensor status clearly, which made our demonstration easy to follow.'],
    ['Santhosh Rao', 5, '2026-05-07', 'Component list and pin mapping table are accurate, so there was no wiring guesswork.'],
    ['Bhavana Shetty', 5, '2026-04-15', 'A compact, practical smart home prototype with reliable safety alerts and clean documentation.'],
  ],
  CLOUD01: [
    ['Aditya Rao', 5, '2026-10-26', 'Chunked uploads and deduplication are implemented properly — the storage savings are visible in the demo.'],
    ['Merin Joseph', 5, '2026-09-26', 'Version history works exactly as described and is easy to explain during a viva.'],
    ['Karthik Nair', 4, '2026-09-02', 'Role-based sharing is well thought out; permissions are enforced on the server, not just hidden in the UI.'],
    ['Shalini Menon', 5, '2026-08-20', 'The activity audit log is a nice enterprise touch that most student cloud projects miss.'],
    ['Vinay Kumar', 5, '2026-07-28', 'Spring Boot configuration is clean, and the S3 integration guide covers IAM setup carefully.'],
    ['Neethu Rao', 4, '2026-07-09', 'LocalStack fallback is mentioned for testing without AWS credentials, which helped me a lot.'],
    ['Pranav Shetty', 5, '2026-06-19', 'A few error messages from the upload API are generic, but the happy path is very stable.'],
    ['Aishwarya Prasad', 5, '2026-05-31', 'Clear REST API documentation with sample requests for every endpoint.'],
    ['Rahul Dev', 4, '2026-05-10', 'The front end is responsive and the file list stays usable even with many uploaded files.'],
    ['Sridevi Nair', 5, '2026-04-19', 'A complete cloud storage implementation with practical features and reliable documentation.'],
  ],
  DS01: [
    ['Naveen Reddy', 5, '2026-10-22', 'The SHAP explainability layer makes the predictions trustworthy and easy to discuss with faculty.'],
    ['Ishita Rao', 5, '2026-09-23', 'Early-risk alerts are practical — the dashboard flags at-risk students before final exams, as intended.'],
    ['Manasa Kumar', 5, '2026-09-07', 'Good comparison of regression models with cross-validation instead of a single train/test split.'],
    ['Adarsh Nair', 5, '2026-08-15', 'Feature engineering around attendance and internal marks is clearly documented.'],
    ['Keerthi Shetty', 4, '2026-07-24', 'The Streamlit dashboard is intuitive and renders quickly even with a few thousand records.'],
    ['Sagar Menon', 5, '2026-07-11', 'Missing-value imputation steps are explained, though a few categorical encodings need more comments.'],
    ['Pavithra Rao', 5, '2026-06-21', 'RMSE and MAE are reported together, which gives a balanced view of model performance.'],
    ['Arjun Shetty', 5, '2026-06-02', 'The dataset schema is described in the README, so I could test with a sample CSV of my own.'],
    ['Divya Bhat', 4, '2026-05-13', 'Risk ranking output is exportable, which makes the project feel ready for real deployment.'],
    ['Prakash Rao', 5, '2026-04-21', 'A well-explained data science project with a clear problem statement and useful visualisations.'],
  ],
  NS301: [
    ['Sai Kiran', 4, '2026-10-29', 'The NS-3 scenario scripts produce clean throughput and packet delivery ratio graphs, though larger runs need patience.'],
    ['Meghana Rao', 5, '2026-10-05', 'Latency and packet loss are analysed together, giving a complete picture of network performance.'],
    ['Vigneshwaran P', 4, '2026-09-13', 'Good explanation of the simulation parameters and how each one affects the traffic pattern.'],
    ['Ashwini Kumar', 5, '2026-08-22', 'The pcap capture workflow is documented, so I could verify results in Wireshark myself.'],
    ['Pradeep Nair', 5, '2026-08-05', 'Comparison across different traffic loads is thorough and the results are easy to reproduce.'],
    ['Shruthi Menon', 4, '2026-07-18', 'Simulation runtime is long for larger topologies, but the provided scripts include useful logging.'],
    ['Karthick Raja', 5, '2026-06-29', 'The report explains queue management and routing metrics clearly — great for viva preparation.'],
    ['Nandhana Varma', 5, '2026-06-08', 'Graphs are generated by a Python script, which made customising them for my report simple.'],
    ['Sandeep Kumar', 4, '2026-05-20', 'Code organisation by scenario is helpful; switching between TCP and UDP traffic takes one flag.'],
    ['Haripriya Nair', 5, '2026-04-25', 'A solid, well-documented NS-3 project with meaningful performance analysis and honest results.'],
  ],
};
const PROJECT_ALIASES = [
  { code: 'JV01', id: 1, slug: 'secure-cloud-data-storage-deduplication-abe' },
  { code: 'PY01', id: 2, slug: 'ai-automated-brain-tumor-detection-segmentation-cnn-resnet' },
  { code: 'DL01', id: 3, slug: 'deep-fake-video-audio-synthesis-detection-attention' },
  { code: 'IOT01', id: 4, slug: 'smart-iot-precision-agriculture-lorawan-soil-telemetry' },
  { code: 'AND01', id: 5, slug: 'ai-women-safety-sos-emergency-response-app' },
  { code: 'ML01', id: 6, slug: 'credit-card-fraud-detection-graph-neural-networks' },
  { code: 'NET01', id: 7, slug: 'decentralized-ehr-sharing-blockchain-smart-contracts' },
  { code: 'MAT01', id: 8, slug: 'early-diabetic-retinopathy-grading-morphological-wavelets' },
  { code: 'VLSI01', id: 9, slug: 'design-and-fpga-implementation-of-low-power-128-bit-aes-cryptographic-accelerator-vlsi01' },
  { code: 'NS01', id: 10, slug: 'qos-aware-energy-efficient-routing-protocol-for-underwater-acoustic-sensor-networks-uasns-ns01' },
  { code: 'PHP01', id: 11, slug: 'automated-smart-college-campus-erp-and-examination-hall-management-system-php01' },
  { code: 'EEE01', id: 12, slug: 'grid-connected-solar-pv-system-with-maximum-power-point-tracking-mppt-using-incremental-conductance-eee01' },
  { code: 'MINI01', id: 13, slug: 'smart-home-automation-with-speech-recognition-and-multi-sensor-safety-warning-mini01' },
  { code: 'CLOUD01', id: 24, slug: 'cloud-based-file-storage-and-management-system-cloud01' },
  { code: 'DS01', id: 25, slug: 'student-performance-prediction-and-analysis-using-machine-learning-ds01' },
  { code: 'NS301', id: 36, slug: 'performance-analysis-of-network-traffic-using-ns3-simulator-ns301' },
];
const toReview = (code, index, entry) => ({
  id: `sample-${code}-${index + 1}`,
  student_name: entry[0],
  rating: entry[1],
  date: entry[2],
  feedback: entry[3],
  isSample: true,
});
export const SAMPLE_REVIEWS_BY_PROJECT = Object.freeze(
  Object.fromEntries(
    Object.entries(RAW_REVIEWS).map(([code, entries]) => [
      code,
      Object.freeze(entries.map((entry, index) => Object.freeze(toReview(code, index, entry)))),
    ])
  )
);
const ALIAS_TO_CODE = (() => {
  const map = {};
  PROJECT_ALIASES.forEach(({ code, id, slug }) => {
    map[code.toLowerCase()] = code;
    map[String(id)] = code;
    map[slug.toLowerCase()] = code;
  });
  return map;
})();
export const getSampleReviews = (identifier) => {
  const key = String(identifier ?? '').trim().toLowerCase();
  if (!key) return [];
  const code = ALIAS_TO_CODE[key] || Object.keys(SAMPLE_REVIEWS_BY_PROJECT).find((item) => item.toLowerCase() === key);
  return code ? SAMPLE_REVIEWS_BY_PROJECT[code] : [];
};
export const summarizeReviews = (reviews = []) => {
  const breakdown = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  let sum = 0;
  reviews.forEach((review) => {
    const rating = Number(review.rating);
    if (breakdown[rating] !== undefined) breakdown[rating] += 1;
    sum += rating;
  });
  const total = reviews.length;
  return {
    average: total ? Math.round((sum / total) * 10) / 10 : 0,
    total,
    breakdown,
  };
};
