/**
 * Idempotent seed for exactly three additional Data Science projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug/title that already exists, so the script can be re-run.
 *  - Uses the existing Data Science domain (id 8, slug `data-science`). Like the
 *    existing DS01 row, these projects use category id 2; the authoritative
 *    domain is stored in `domain_slug`.
 *  - Explicitly refuses to insert the existing DS01 project title.
 *  - Resolves card images at runtime so image-format changes cannot leave a
 *    broken `/uploads/images/...` link behind.
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const { UPLOAD_ROOT } = require('../config/uploads');
const IMAGES_DIR = path.join(UPLOAD_ROOT, 'images');

const FORBIDDEN_TITLES = [
  'Student Performance Prediction and Analysis Using Machine Learning'
];

const findCardImage = (key) => {
  const match = fs.readdirSync(IMAGES_DIR).find(
    (name) => name.startsWith(`card_image-data-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'DS02',
    slug: 'retail-sales-forecasting-business-analytics-system-ds02',
    title: 'Retail Sales Forecasting & Business Analytics System',
    technology: 'Python, Pandas, NumPy, Scikit-learn, Matplotlib, Power BI, MySQL',
    short: 'A Python and Power BI retail analytics platform that studies sales trends, product performance, revenue, profit margins and customer behaviour, then forecasts future sales.',
    abstract: `Retail businesses generate large volumes of transaction data, but raw records alone do not explain which products perform well, when demand changes or how profit margins move. This project develops a data analytics platform that loads retail sales data from MySQL into Python, cleans and prepares it with Pandas and NumPy, and applies statistical analysis and machine learning forecasting with Scikit-learn. The system analyses product performance, store or region-wise revenue, profit margins, customer purchasing patterns and seasonal sales trends. Matplotlib visualisations and an interactive Power BI dashboard present the most useful business insights to decision makers. A forecasting model is trained on historical sales and evaluated before predicting future demand. The final application supports inventory planning, promotional decisions and data-driven business strategy through clear charts, summary metrics and an explainable forecast workflow.`,
    introduction: `Retail sales data contains valuable signals about customer demand, product performance and profitability. This project combines Python-based analysis with a Power BI dashboard so that managers can see current performance and probable future sales in one place. Forecasts and visual summaries turn historical transactions into practical business decisions.`,
    problem: `Retailers often keep sales records in databases but struggle to convert them into timely insight. Manual spreadsheets make it difficult to identify demand trends, low-margin products, seasonal changes or likely future sales. This can lead to overstocking, stock-outs, poorly targeted promotions and decisions based on intuition rather than evidence.`,
    existing: `Existing reporting is usually limited to static registers, spreadsheet summaries or basic database queries. Such reports show what has already happened but rarely explain customer purchasing patterns, compare profit contribution across products, or provide a validated forecast that can guide purchasing and staffing decisions.`,
    proposed: `The proposed platform imports MySQL sales records into a Python analytics pipeline where data is cleaned, transformed and aggregated. Pandas and NumPy prepare transaction-level data, while Scikit-learn trains and evaluates a sales forecasting model. The system calculates revenue, profit margin, product ranking, customer purchase behaviour and time-based trends. Matplotlib charts support technical analysis, and the processed results are exported into Power BI for interactive dashboards with filters for date, product, category and region. Users can explore current performance and view forecasted sales with accuracy indicators, enabling faster and more reliable business decisions.`,
    features: [
      'Retail sales data import from MySQL',
      'Data cleaning and transformation with Pandas and NumPy',
      'Product performance and ranking analysis',
      'Revenue and profit margin calculation',
      'Customer purchasing pattern analysis',
      'Time-based sales trend analysis',
      'Machine learning sales forecasting with Scikit-learn',
      'Forecast accuracy evaluation',
      'Matplotlib charts for analytical results',
      'Interactive Power BI business dashboard',
      'Date, product and region-based dashboard filters',
      'Business insight reports for decision support'
    ],
    modules: [
      'MySQL Retail Sales Data Connection',
      'Data Cleaning and Missing Value Treatment',
      'Date, Product and Customer Feature Preparation',
      'Revenue, Cost and Profit Margin Calculation',
      'Product Performance Analysis',
      'Customer Purchase Pattern Analysis',
      'Seasonal and Time-Series Trend Analysis',
      'Sales Forecasting Model Training',
      'Model Evaluation and Accuracy Measurement',
      'Future Sales Prediction Module',
      'Matplotlib Visualisation and Power BI Export',
      'Interactive Dashboard and Business Report Generation'
    ],
    software: 'Python 3.10 or later, Jupyter Notebook or VS Code, Pandas, NumPy, Scikit-learn, Matplotlib, MySQL Server, MySQL Workbench and Microsoft Power BI Desktop',
    hardware: 'PC or laptop with 8 GB RAM, 4 GB free storage and internet access for package installation; no specialised hardware is required',
    image: 'retail-forecasting',
    featured: 0,
    price: 2899,
    original: 4499
  },
  {
    code: 'DS03',
    slug: 'healthcare-data-analytics-patient-risk-analysis-system-ds03',
    title: 'Healthcare Data Analytics & Patient Risk Analysis System',
    technology: 'Python, Pandas, NumPy, Matplotlib, Seaborn, Flask, MySQL',
    short: 'A healthcare analytics application that examines patient records, health indicators and treatment history to identify trends, risk factors and analytical reports for clinical decision support.',
    abstract: `Healthcare providers collect patient records, diagnoses, treatment details and routine health indicators, yet these records are often used only for administration. This project builds a healthcare data analytics system that stores records in MySQL and analyses them with Python. Pandas and NumPy are used for cleaning, aggregation and statistical preparation, while Matplotlib and Seaborn produce clear visualisations of health trends, demographics, indicator distributions and historical treatment patterns. The system examines risk factors such as age, blood pressure, glucose level, body mass index and previous conditions, then assigns patient risk categories using transparent analytical rules. A lightweight Flask interface allows users to view patient summaries, indicators, risk findings and generated reports. The project supports healthcare decision-making by highlighting trends across the dataset and flagging patients who may require closer review, while presenting the results in an accessible analytical format.`,
    introduction: `Patient data can reveal patterns that are not visible from a single record. This project analyses health indicators, demographics and treatment history to identify trends and risk factors. A Flask-based view presents the findings and reports so healthcare staff or students can explore the results without working directly with raw database tables.`,
    problem: `Hospital and clinic datasets are frequently fragmented, repetitive and difficult to interpret. Without structured analysis, important trends in health indicators or historical treatments can be overlooked. Manual review is time-consuming and does not provide consistent risk categorisation or reusable visual reports for decision support.`,
    existing: `Existing hospital information systems focus mainly on storing records, appointments and billing. Their built-in reports are usually administrative and do not explore relationships between patient indicators, trends over time, risk factors and treatment history in a way that supports analytical study.`,
    proposed: `The proposed system connects a MySQL healthcare dataset to a Python analysis pipeline. Records are cleaned and standardised, then grouped by demographic, health indicator and treatment history. Statistical summaries and Seaborn or Matplotlib plots show distributions, correlations and trends. A rule-based analytical risk model combines indicators such as elevated glucose, blood pressure, BMI and age to classify patient risk levels and list contributing factors. A Flask application presents patient summaries, risk scores, visualisations and downloadable or printable analytical reports. The system remains explainable: every risk category can be traced back to the indicators that produced it.`,
    features: [
      'Patient record management in MySQL',
      'Healthcare data cleaning with Pandas and NumPy',
      'Demographic and treatment history analysis',
      'Health indicator distribution and trend visualisation',
      'Risk factor identification',
      'Patient risk category assignment',
      'Contributing factor explanation',
      'Statistical healthcare reporting',
      'Matplotlib and Seaborn charts',
      'Flask analytical dashboard',
      'Patient summary and report view',
      'Decision-support insights for healthcare review'
    ],
    modules: [
      'MySQL Patient and Treatment Data Store',
      'Data Import, Cleaning and Standardisation',
      'Demographic Profile Analysis',
      'Health Indicator Summary and Comparison',
      'Historical Treatment Pattern Analysis',
      'Health Trend and Correlation Visualisation',
      'Risk Factor Rule Configuration',
      'Patient Risk Score Calculation',
      'Contributing Factor Extraction',
      'Flask Dashboard and Patient Summary Pages',
      'Analytical Report Generation',
      'Result Validation and Documentation'
    ],
    software: 'Python 3.10 or later, Pandas, NumPy, Matplotlib, Seaborn, Flask, MySQL Server, MySQL Workbench, VS Code or Jupyter Notebook',
    hardware: 'PC or laptop with 8 GB RAM, 4 GB free storage and internet access for package installation; no medical devices or specialised hardware are required',
    image: 'healthcare-analytics',
    featured: 0,
    price: 3199,
    original: 4999
  },
  {
    code: 'DS04',
    slug: 'smart-traffic-data-analytics-accident-trend-prediction-system-ds04',
    title: 'Smart Traffic Data Analytics & Accident Trend Prediction System',
    technology: 'Python, Pandas, NumPy, Scikit-learn, Matplotlib, Flask, MySQL',
    short: 'A traffic data science application that finds accident-prone areas, peak hours, accident patterns and contributing factors, then predicts accident trends for road safety planning.',
    abstract: `Traffic accidents are influenced by location, time, weather, road conditions and driver-related factors. This project analyses historical traffic and accident datasets to identify accident-prone areas, peak traffic hours, recurring patterns and road safety trends. Data is stored in MySQL and processed in Python using Pandas and NumPy. Scikit-learn is used to build a predictive model that estimates accident likelihood or trend direction from historical features, while Matplotlib visualisations present hotspot locations, hourly and seasonal patterns, factor contributions and predicted changes. A Flask application provides a simple interface for exploring dashboards and reports. The system produces statistical evidence that can help transport planners identify high-risk zones, understand when risk increases and prioritise safety measures such as signage, signal timing or awareness campaigns. The emphasis is on transparent analysis and practical interpretation rather than hardware deployment.`,
    introduction: `Historical accident records can show where and when road risk is highest. This project turns those records into analytical dashboards and trend predictions. By combining location, time and contributing-factor analysis, the system helps explain accident patterns and supports data-driven traffic planning and road safety improvements.`,
    problem: `Traffic departments and city planners often have accident records but limited tools to detect hotspots, peak-risk hours or emerging trends. Reviewing records manually makes it hard to prioritise interventions. Without predictive analysis, safety measures are often reactive rather than based on measured risk.`,
    existing: `Traditional accident reporting focuses on registering incidents and producing periodic totals. These reports rarely combine hotspot detection, time-based analysis, contributing-factor comparison and prediction in one system, so decision makers receive limited guidance on where and when safety improvements are most needed.`,
    proposed: `The proposed system stores traffic and accident records in MySQL and processes them through a Python analytics pipeline. Pandas and NumPy clean the data and engineer features such as hour, day, month, location and road condition. Statistical analysis identifies accident-prone zones, peak hours and recurring patterns. A Scikit-learn model is trained on historical features to predict accident likelihood or trend categories and is evaluated with suitable classification or regression metrics. Matplotlib charts show hotspot rankings, hourly trends, seasonal variation, factor contribution and predicted risk. A Flask dashboard lets users filter results and view reports. The output supports evidence-based traffic planning, targeted enforcement and road safety campaigns.`,
    features: [
      'Traffic and accident dataset storage in MySQL',
      'Data cleaning with Pandas and NumPy',
      'Accident hotspot and location analysis',
      'Peak traffic hour identification',
      'Accident pattern and seasonal trend analysis',
      'Contributing factor analysis',
      'Accident trend prediction with Scikit-learn',
      'Model evaluation and performance metrics',
      'Matplotlib visual analytics',
      'Flask dashboard and report interface',
      'Location and time-based filtering',
      'Road safety planning insights'
    ],
    modules: [
      'MySQL Traffic and Accident Data Store',
      'Dataset Cleaning and Feature Engineering',
      'Location-wise Accident Hotspot Analysis',
      'Hourly, Daily and Seasonal Trend Analysis',
      'Contributing Factor Comparison',
      'Predictive Model Training with Scikit-learn',
      'Model Validation and Metric Reporting',
      'Accident Trend and Risk Prediction',
      'Matplotlib Chart Generation',
      'Flask Dashboard Development',
      'Statistical Report Generation',
      'Road Safety Recommendation Summary'
    ],
    software: 'Python 3.10 or later, Pandas, NumPy, Scikit-learn, Matplotlib, Flask, MySQL Server, MySQL Workbench and VS Code or Jupyter Notebook',
    hardware: 'PC or laptop with 8 GB RAM, 4 GB free storage and internet access for package installation; no traffic sensors or specialised hardware are required',
    image: 'traffic-analytics',
    featured: 0,
    price: 2999,
    original: 4699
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
async function seedDataScienceProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [2]);
    if (category.length === 0 || category[0].slug !== 'python-projects') {
      throw new Error('Expected category id 2 to match the category used by the existing DS01 project.');
    }

    for (const project of projects) {
      if (FORBIDDEN_TITLES.some((title) => title.toLowerCase() === project.title.toLowerCase())) {
        throw new Error(`Refusing to insert excluded existing title: ${project.title}`);
      }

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
        2, // Same category as the existing DS01 Data Science row.
        'data-science', // Authoritative domain (domain id 8).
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
    console.log(`\nData Science seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('Data Science seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedDataScienceProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedDataScienceProjects, projects };
