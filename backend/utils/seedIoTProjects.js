/**
 * Idempotent seed for exactly three additional Internet of Things (IoT)
 * projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug that already exists, so the script can be re-run.
 *  - Uses the existing IoT category (id 5) and domain (id 3,
 *    slug `iot-projects`) without creating either.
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
    (name) => name.startsWith(`card_image-iot-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'IOT02',
    slug: 'iot-smart-agriculture-automatic-irrigation-iot02',
    title: 'IoT-Based Smart Agriculture & Automatic Irrigation System',
    technology: 'ESP32, Arduino, Soil Moisture Sensor, DHT11/DHT22, MQTT, IoT Dashboard',
    short: 'An IoT smart agriculture system that monitors soil moisture, temperature and humidity in real time, automatically controls irrigation and provides a remote monitoring dashboard.',
    abstract: `Water management is one of the most important operational decisions in agriculture, yet irrigation is often scheduled by habit rather than measured soil condition. This project implements an IoT-enabled smart agriculture and automatic irrigation system that continuously measures soil moisture, ambient temperature and relative humidity using a soil moisture probe and DHT11/DHT22 sensors connected to an ESP32/Arduino controller. Sensor readings are published through MQTT and stored for remote monitoring on an IoT dashboard. The system compares moisture against configurable thresholds to switch a water pump automatically, while a manual override supports maintenance and exceptional conditions. Users can review live readings, historical sensor trends, irrigation schedules and water usage from a web or mobile dashboard, and threshold-based alerts highlight dry soil or abnormal environmental readings. By linking measurement directly to pump control, the system demonstrably reduces water wastage and supports more consistent crop growing conditions. The design is low-cost, modular and suitable for greenhouse, field and final-year agricultural IoT deployments.`,
    introduction: `Smart agriculture applies sensing and connectivity to make field decisions based on measured conditions. This project focuses on irrigation: soil moisture, temperature and humidity are sampled continuously, sent to a dashboard and used to decide when a pump should run. Automatic scheduling saves water and labour, while manual control and history keep the farmer in charge and make every action reviewable.`,
    problem: `Conventional irrigation is commonly timed manually or by a fixed schedule that ignores current soil moisture and weather. This causes over-watering, water wastage, poor root aeration and unnecessary energy use. Under-watering is equally damaging, and without recorded sensor history it is difficult to know why a crop performed poorly or when a pump last operated.`,
    existing: `Farmers typically inspect soil by touch, switch pumps manually and keep little or no record of environmental conditions. Existing timers can run a pump at fixed intervals but cannot react to actual soil moisture. Monitoring, control and history are separate tasks, so decisions rely on presence in the field rather than reliable remote data.`,
    proposed: `The proposed system uses ESP32/Arduino with soil moisture and DHT sensors to collect field data, MQTT to transport readings and an IoT dashboard to display live status and history. Configurable moisture thresholds trigger the water pump automatically; an irrigation schedule and manual override provide flexible control. Every reading and pump event is stored so users can inspect water usage, sensor trends and alert history. Threshold-based notifications warn when moisture drops below the target range. The architecture separates sensing, communication, control and presentation so additional sensors or irrigation zones can be added later.`,
    features: [
      'Real-time soil moisture monitoring',
      'Temperature and humidity monitoring',
      'Automatic water pump control',
      'Smart irrigation scheduling',
      'Manual irrigation control',
      'Mobile/web monitoring dashboard',
      'Sensor data history',
      'Water usage monitoring',
      'Threshold-based alerts'
    ],
    modules: [
      'ESP32 / Arduino Sensor Acquisition',
      'Soil Moisture Probe Interface',
      'DHT11 / DHT22 Temperature and Humidity Interface',
      'MQTT Communication and Dashboard Publishing',
      'Configurable Moisture Threshold Logic',
      'Automatic Water Pump and Relay Control',
      'Smart Irrigation Scheduler and Manual Override',
      'Live Web / Mobile Monitoring Dashboard',
      'Sensor History and Water Usage Storage',
      'Threshold Alert and Notification Module'
    ],
    software: 'Arduino IDE / PlatformIO, ESP32 or Arduino core, MQTT broker, Node-RED or web IoT dashboard, Python or Node.js logging service, Firebase/InfluxDB optional storage, HTML5/CSS3 and JavaScript',
    hardware: 'ESP32 or Arduino with Wi-Fi, soil moisture sensor, DHT11/DHT22 sensor, relay module, water pump and tubing, power supply, optional solar supply and Weatherproof enclosure',
    image: 'smart-agriculture',
    featured: 0,
    price: 2699,
    original: 4299
  },
  {
    code: 'IOT03',
    slug: 'iot-smart-home-automation-energy-monitoring-iot03',
    title: 'IoT-Based Smart Home Automation & Energy Monitoring System',
    technology: 'ESP8266, ESP32, Relay Module, IoT, Firebase, MQTT',
    short: 'A smart home platform that remotely controls appliances and monitors electricity consumption through a web/mobile dashboard with live device status, scheduling and energy alerts.',
    abstract: `Smart home systems improve convenience, but unmonitored appliances are also a significant source of avoidable electricity use. This project delivers an IoT-based home automation and energy monitoring platform that connects lights, fans and other household appliances to ESP8266/ESP32 controllers through relay modules. Commands and device status travel between the controllers and the cloud using MQTT, with Firebase used for authentication, real-time state synchronisation and configuration. Users control appliances remotely from a web or mobile dashboard, see whether each device is on or off in real time, apply schedules and automation rules, and review power consumption analytics. Energy usage readings are aggregated into daily and monthly views, and configurable alerts notify users when consumption crosses a threshold or a device stays on unexpectedly. The system demonstrates secure device control, bidirectional cloud communication, relay safety and practical energy awareness. It is designed as a complete final-year prototype with separate device, cloud, dashboard and notification layers.`,
    introduction: `Home automation and energy monitoring are most useful when combined: controlling an appliance remotely means little without knowing what it consumes. This project places device switching and electricity measurement in one dashboard. Users can switch a light or fan, immediately see the resulting state and power reading, and review usage patterns over time to change behaviour.`,
    problem: `Household appliances are often left running unintentionally because occupants cannot see live status or consumption from wherever they are. Manual switching cannot enforce schedules, and a conventional electricity bill arrives too late to influence daily behaviour. Existing smart plugs can be isolated, expensive and lack a unified view of multiple devices with historical analytics.`,
    existing: `Homes typically use manual wall switches and an electricity meter that reports a cumulative reading. Basic timer plugs switch one appliance on a fixed clock with no remote status, no cloud record and no analytics. There is no simple way to compare usage by appliance, automate rules or receive an alert when consumption becomes abnormal.`,
    proposed: `The proposed system uses ESP8266/ESP32 boards and relay modules to switch appliances under software control. MQTT carries commands and device state to a broker; Firebase provides user authentication, real-time database state and rule configuration. A responsive web/mobile dashboard offers remote light and fan control, live status indicators, device scheduling, automation rules, power usage analytics and energy alerts. Consumption data is stored with timestamps so daily and monthly reports can be generated. Relay state is acknowledged by the controller, so the dashboard shows confirmed device status rather than only the last command sent.`,
    features: [
      'Remote light and fan control',
      'Smart appliance switching',
      'Real-time device status',
      'Energy consumption monitoring',
      'Power usage analytics',
      'Device scheduling',
      'Mobile/web dashboard',
      'Smart automation rules',
      'Energy usage alerts'
    ],
    modules: [
      'ESP8266 / ESP32 Device Controller',
      'Relay Module Appliance Switching',
      'MQTT Command and Status Messaging',
      'Firebase Authentication and Real-Time State',
      'Remote Light, Fan and Appliance Control',
      'Live Device Status Synchronisation',
      'Energy Metering and Power Calculation',
      'Power Usage Analytics and Reports',
      'Device Scheduling and Automation Rules',
      'Web / Mobile Dashboard with Energy Alerts'
    ],
    software: 'Arduino IDE, ESP8266/ESP32 cores, MQTT broker, Firebase Authentication and Realtime Database/Firestore, Node.js or Python gateway, Chart.js or equivalent charting library, HTML5/CSS3 and JavaScript',
    hardware: 'ESP8266 or ESP32 development board, 2/4-channel relay module, AC bulb and fan loads with proper enclosure, current/voltage sensor such as ACS712 or PZEM module, regulated power supply and a routed Wi-Fi connection',
    image: 'smart-home',
    featured: 0,
    price: 2799,
    original: 4399
  },
  {
    code: 'IOT04',
    slug: 'iot-industrial-equipment-predictive-maintenance-iot04',
    title: 'IoT-Based Industrial Equipment Monitoring & Predictive Maintenance System',
    technology: 'ESP32, Vibration Sensors, Temperature Sensors, MQTT, Python, Cloud Dashboard',
    short: 'An industrial IoT platform that streams machine vibration, temperature and operating status to a cloud dashboard, detects abnormal conditions and raises predictive maintenance alerts.',
    abstract: `Unexpected machine failure interrupts production and costs far more than planned maintenance. This project implements an industrial IoT monitoring and predictive maintenance system around an ESP32 gateway connected to vibration and temperature sensors on a machine. The controller samples sensor readings at regular intervals, tags them with operating status and publishes them to a cloud platform over MQTT. A Python service receives and stores the stream, applies threshold and trend-based rules to detect abnormal vibration or rising temperature, and updates a machine health dashboard. Operators can view real-time readings, historical sensor charts, equipment status and health scores; when a pattern suggests developing faults, the system generates predictive maintenance alerts and notifications before failure occurs. Equipment status reports summarise uptime and alert history for maintenance planning. The project demonstrates industrial sensor interfacing, MQTT telemetry, time-series storage, anomaly rule design and a practical dashboard that connects condition monitoring to maintenance action.`,
    introduction: `Predictive maintenance shifts servicing from a fixed calendar or a reactive breakdown to the actual condition of equipment. This project watches vibration and temperature, two indicators that change before many mechanical faults become critical. Readings move from the sensor to an ESP32, through MQTT, into a Python service and finally onto a dashboard where abnormal conditions become clear maintenance alerts.`,
    problem: `Factories commonly inspect machines periodically or repair them only after failure. Both approaches are costly: periodic checks miss fast-developing faults, while reactive repairs cause unplanned downtime. Manual logbooks do not capture continuous vibration and temperature trends, so early warning signs are usually invisible until a machine stops.`,
    existing: `Maintenance teams rely on scheduled inspections, operator observations and paper or spreadsheet logs. Some machines have local gauges, but readings are not streamed, compared against thresholds or retained as a searchable history. Without trend data, it is difficult to decide whether a machine is healthy, needs observation or should be serviced immediately.`,
    proposed: `The proposed system attaches vibration and temperature sensors to equipment and connects them to an ESP32 gateway. Sensor samples and machine operating state are published via MQTT to a Python backend that validates, timestamps and stores them. Rule-based analysis compares live readings with configured limits and tracks short-term trends to flag abnormal conditions. A cloud dashboard presents real-time machine status, vibration and temperature charts, a health indicator, historical sensor data, equipment status reports and a maintenance notification feed. Alert thresholds are configurable per machine, allowing the same architecture to cover different equipment types. Historical records support maintenance decisions and post-service comparison.`,
    features: [
      'Real-time machine monitoring',
      'Vibration monitoring',
      'Temperature monitoring',
      'Machine operating status',
      'Abnormal condition detection',
      'Predictive maintenance alerts',
      'Historical sensor data',
      'Machine health dashboard',
      'Equipment status reports',
      'Maintenance notification system'
    ],
    modules: [
      'ESP32 Industrial Sensor Gateway',
      'Vibration Sensor Acquisition and Filtering',
      'Temperature Sensor Interface',
      'Machine Operating Status Detection',
      'MQTT Telemetry Publishing and Subscription',
      'Python Data Ingestion and Time-Series Storage',
      'Threshold and Trend-Based Abnormality Detection',
      'Predictive Maintenance Alert Engine',
      'Historical Sensor Charts and Health Dashboard',
      'Equipment Reports and Maintenance Notifications'
    ],
    software: 'Arduino IDE / PlatformIO, ESP32 core, MQTT broker (Mosquitto), Python 3.10+, pandas/NumPy, SQLite/PostgreSQL or InfluxDB, FastAPI/Flask service, Chart.js or Grafana dashboard and HTML5/CSS3/JavaScript',
    hardware: 'ESP32 development board, vibration sensor such as ADXL345 or SW-420, temperature sensor such as DS18B20 or DHT22, optional current sensor, signal conditioning and enclosure, stable power supply and Wi-Fi or Ethernet gateway access',
    image: 'industrial-monitoring',
    featured: 0,
    price: 3299,
    original: 5199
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
async function seedIoTProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [5]);
    if (category.length === 0 || category[0].slug !== 'iot-projects') {
      throw new Error('Expected category id 5 to be the existing IoT Projects category.');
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
        5, // Existing IoT Projects category.
        'iot-projects', // Authoritative domain (domain id 3).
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
    console.log(`\nIoT seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('IoT seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedIoTProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedIoTProjects, projects };
