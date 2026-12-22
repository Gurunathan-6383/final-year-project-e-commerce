/**
 * Idempotent seed for exactly three additional Deep Learning projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug that already exists, so the script can be re-run.
 *  - Uses the existing Deep Learning category (id 4) and domain (id 2,
 *    slug `deep-learning`) without creating either.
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
    (name) => name.startsWith(`card_image-deep-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'DL02',
    slug: 'deep-learning-brain-tumor-detection-mri-dl02',
    title: 'Deep Learning-Based Brain Tumor Detection Using MRI Images',
    technology: 'Python, TensorFlow, Keras, CNN, Flask',
    short: 'A CNN-based medical image analysis system that detects brain tumors from uploaded MRI scans and presents predictions with confidence scores through a responsive web interface.',
    abstract: `Brain tumor diagnosis depends heavily on the interpretation of MRI scans, a task that is time-consuming and subject to variation between specialists. This project implements a deep learning-based medical image analysis system that classifies uploaded MRI images as tumor or no-tumor using a Convolutional Neural Network built with TensorFlow and Keras. Submitted scans are validated, resized, normalised and enhanced before inference, and the trained model returns a prediction together with a confidence score. A Flask API handles image upload, preprocessing, model inference and storage of prediction records, while the browser interface provides a clear result view, confidence gauge and analysis history. Registered users can review earlier scans, and administrators can monitor prediction volume and system activity. The project demonstrates practical CNN classification for medical imaging, careful preprocessing, prediction traceability and accessible full-stack delivery without replacing clinical judgement.`,
    introduction: `Magnetic Resonance Imaging produces detailed views of brain structure, but reviewing every scan manually is demanding and prone to fatigue-related error. This project applies convolutional neural networks to support the screening stage: an MRI image is preprocessed, passed through a trained CNN and returned with a clear tumor/non-tumor prediction and a percentage confidence value. The interface keeps the workflow simple so the technology can be demonstrated as an assistive decision-support tool.`,
    problem: `Manual MRI interpretation requires specialist availability and can take considerable time. In busy diagnostic settings, scans queue up and subtle abnormalities may be missed. Existing file-based workflows also make it difficult to revisit earlier analyses or compare confidence values over time. An automated screening system that stores each prediction and presents results consistently can help prioritise cases and support review.`,
    existing: `Hospitals and labs typically view MRI scans in dedicated viewers and record findings manually in reports or spreadsheets. There is no automated first-pass classifier, no standardised confidence indicator and no central history that links an uploaded image to its prediction. Results depend entirely on the available specialist at the time of review.`,
    proposed: `The proposed system stores users, uploads and prediction records in a database and exposes them through a Flask REST API. Python handles image validation, resizing, normalisation and optional contrast enhancement before a TensorFlow/Keras CNN performs binary classification. The model output is converted into a tumor/no-tumor label and a confidence percentage. A responsive web interface supports login, MRI upload, result visualisation and personal prediction history, while an admin dashboard summarises analysis counts and recent activity. The system is positioned as decision support, with final diagnosis remaining with a medical professional.`,
    features: [
      'User login and registration',
      'MRI image upload',
      'Image preprocessing',
      'CNN-based tumor classification',
      'Tumor prediction results',
      'Confidence score visualization',
      'Prediction history',
      'Medical image analysis dashboard',
      'Admin dashboard',
      'Responsive web interface'
    ],
    modules: [
      'User Registration and Authentication',
      'MRI Image Upload and Validation',
      'Image Resizing, Normalisation and Enhancement',
      'Convolutional Neural Network Tumor Classifier',
      'Tumor / No-Tumor Prediction Output',
      'Confidence Score Calculation and Gauge',
      'Personal Prediction History',
      'Medical Image Analysis Dashboard',
      'Administrator Monitoring Dashboard',
      'Responsive Web Interface'
    ],
    software: 'Python 3.10+, TensorFlow, Keras, OpenCV, NumPy, Flask, SQLite/MySQL, HTML5/CSS3 and JavaScript',
    hardware: 'PC or laptop with 8 GB RAM; GPU recommended for model training; webcam not required; deployable on a local or small cloud server',
    image: 'mri-tumor',
    featured: 0,
    price: 2899,
    original: 4599
  },
  {
    code: 'DL03',
    slug: 'real-time-facial-emotion-recognition-deep-learning-dl03',
    title: 'Real-Time Facial Emotion Recognition Using Deep Learning',
    technology: 'Python, TensorFlow, Keras, OpenCV, CNN',
    short: 'A computer vision system that detects faces from a webcam or uploaded image and classifies facial expressions in real time with confidence values and statistics.',
    abstract: `Facial expressions carry useful information about human state and interaction, but recognising them consistently from images or video is difficult with rule-based methods. This project builds a real-time facial emotion recognition system that combines OpenCV face detection with a convolutional neural network implemented in TensorFlow and Keras. A webcam stream or uploaded image is processed frame by frame: faces are located, cropped, resized and normalised before the CNN predicts an expression category such as happy, sad, angry, surprise, neutral or fear. The interface displays the detected face with a bounding box, the predicted emotion and its confidence value, while a dashboard aggregates prediction counts and keeps a history of earlier analyses. An administrator interface provides usage overview and record management. The system demonstrates practical computer vision, real-time inference, model confidence reporting and interactive visualisation.`,
    introduction: `Emotion recognition from facial images is a well-known computer vision problem with applications in human-computer interaction, learning analytics and customer experience research. This project makes the pipeline tangible: a webcam or uploaded photo is analysed live, a detected face is classified by a deep learning model, and both the label and confidence are shown immediately. Aggregated statistics turn individual predictions into a useful overview.`,
    problem: `Manual labelling of facial expressions is subjective and cannot operate at video frame rates. Simple image rules break when lighting, head pose or camera distance changes. Many demonstration systems return only a predicted label without showing how certain the model is or storing results for later analysis, which limits their usefulness in a guided project or research demo.`,
    existing: `Available demos often rely on a single image upload, fixed sample photos or cloud APIs. They may detect a face but provide no persistent prediction history, no confidence breakdown and no aggregate statistics. Offline rule-based approaches are fragile under variable capture conditions and do not adapt well to different users.`,
    proposed: `The proposed system uses OpenCV for face detection and frame handling, Python with TensorFlow/Keras for the CNN classifier, and a local data store for predictions and statistics. Each detected face is cropped to a standard size and normalised before inference. The predicted expression, probability and timestamp are saved and shown in a live dashboard with emotion distribution charts and a history table. Users can switch between webcam and image upload modes; administrators can review activity records and manage stored predictions. Confidence values are always displayed beside the label to make the model output transparent.`,
    features: [
      'Webcam-based face detection',
      'Image upload',
      'Facial image preprocessing',
      'Deep learning emotion classification',
      'Emotion detection for facial expressions',
      'Real-time prediction',
      'Confidence score',
      'Emotion statistics dashboard',
      'Prediction history',
      'Admin interface'
    ],
    modules: [
      'Webcam Capture and Image Upload',
      'OpenCV Face Detection and Frame Handling',
      'Facial Crop, Resize and Normalisation',
      'CNN Emotion Classification with TensorFlow/Keras',
      'Real-Time Label and Confidence Display',
      'Emotion Category Statistics and Charts',
      'Prediction History Storage and Review',
      'User Dashboard',
      'Admin Interface for Records and Activity',
      'Responsive Result Presentation'
    ],
    software: 'Python 3.10+, OpenCV, TensorFlow, Keras, NumPy, Pillow, Flask, HTML5/CSS3 and JavaScript',
    hardware: 'PC or laptop with 8 GB RAM and a webcam; GPU recommended for smooth real-time inference; deployable on a local development server',
    image: 'emotion-recognition',
    featured: 0,
    price: 2799,
    original: 4399
  },
  {
    code: 'DL04',
    slug: 'deep-learning-plant-disease-detection-classification-dl04',
    title: 'Deep Learning-Based Plant Disease Detection & Classification',
    technology: 'Python, TensorFlow, Keras, CNN, Flask',
    short: 'An agriculture application that classifies plant leaf images with a CNN, identifies disease categories and presents confidence scores, analysis history and dashboards.',
    abstract: `Plant diseases can reduce crop yield significantly when they are identified late. Visual inspection by field experts is slow and does not scale across large farms. This project implements a deep learning-based plant disease detection and classification system that analyses uploaded leaf images using a Convolutional Neural Network built with TensorFlow and Keras. After preprocessing, the model classifies the image as healthy or diseased and identifies the most likely disease category, returning a confidence score to indicate prediction strength. A Flask API coordinates image upload, inference and storage, while an agriculture dashboard presents analysis history, category distribution and recent results. Admin management controls users and stored analyses. The system supports early identification by giving farmers and students a quick, consistent image-based assessment that can guide further expert review.`,
    introduction: `Leaf symptoms are often the first visible sign of plant disease. This project converts that observation into an automated workflow: a leaf photo is uploaded, normalised and classified by a CNN, then the predicted disease category and confidence are displayed with a record of the analysis. By keeping the interface simple and the results explainable, the system is suitable for a final-year agriculture technology demonstration.`,
    problem: `Farmers and students frequently rely on visual guesswork or delayed expert visits to identify plant diseases. Manual comparison with reference images is unreliable because symptoms vary across crops and lighting conditions. There is also no simple way to keep a history of earlier analyses or review which disease categories occur most often in a given period.`,
    existing: `Conventional disease identification uses printed guides, extension officers or manual image searches. These methods depend on expert availability, are slow during an outbreak and provide no standardised confidence value. Records are rarely stored, so repeated symptoms cannot be compared or counted over time.`,
    proposed: `The proposed application stores uploaded leaf images and prediction metadata through a Flask API and MySQL database. Python preprocessing standardises image size and colour input before a TensorFlow/Keras CNN predicts healthy/diseased status and a disease class. The result page shows the category, confidence score and sample reference information, while the agriculture dashboard provides analysis history and category statistics. An admin panel manages users, records and dashboard data. The classifier is designed as an assistive tool: confirmed treatment decisions still require agricultural expertise.`,
    features: [
      'Plant leaf image upload',
      'Image preprocessing',
      'Deep learning-based disease classification',
      'Plant disease prediction',
      'Healthy and diseased leaf classification',
      'Disease category identification',
      'Prediction confidence score',
      'Analysis history',
      'Agriculture dashboard',
      'Admin management'
    ],
    modules: [
      'Leaf Image Upload and Validation',
      'Image Resizing, Normalisation and Augmentation Preparation',
      'CNN Plant Disease Classifier',
      'Healthy / Diseased Status Detection',
      'Disease Category Identification',
      'Prediction Confidence Scoring',
      'Analysis History and Result Storage',
      'Agriculture Dashboard with Category Statistics',
      'Admin Management of Users and Records',
      'Responsive Web Interface'
    ],
    software: 'Python 3.10+, TensorFlow, Keras, OpenCV, NumPy, Pillow, Flask, MySQL 8, HTML5/CSS3 and JavaScript',
    hardware: 'PC or laptop with 8 GB RAM; GPU recommended for training; smartphone or camera for leaf image capture; deployable locally or on a small cloud server',
    image: 'plant-disease',
    featured: 0,
    price: 2599,
    original: 4099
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
async function seedDeepLearningProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [4]);
    if (category.length === 0 || category[0].slug !== 'deep-learning') {
      throw new Error('Expected category id 4 to be the existing Deep Learning category.');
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
        4, // Existing Deep Learning category.
        'deep-learning', // Authoritative domain (domain id 2).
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
    console.log(`\nDeep Learning seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('Deep Learning seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedDeepLearningProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedDeepLearningProjects, projects };
