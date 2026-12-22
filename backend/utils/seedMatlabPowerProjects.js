/**
 * Idempotent seed for exactly two additional MATLAB & Power Electronics
 * projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug/title that already exists, so the script can be re-run.
 *  - Uses the existing MATLAB & Power Electronics domain (id 10,
 *    slug `matlab-power`). Like the existing EEE01 row, these projects use
 *    category id 12; the authoritative domain is stored in `domain_slug`.
 *  - Explicitly refuses to insert the existing Solar PV/MPPT project title.
 *  - Resolves card images at runtime so image-format changes cannot leave a
 *    broken `/uploads/images/...` link behind.
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const { UPLOAD_ROOT } = require('../config/uploads');
const IMAGES_DIR = path.join(UPLOAD_ROOT, 'images');

const FORBIDDEN_TITLES = [
  'Solar PV System with MPPT Optimization Using MATLAB Simulink',
  'Grid-Connected Solar PV System with Maximum Power Point Tracking (MPPT) Using Incremental Conductance'
];

const findCardImage = (key) => {
  const match = fs.readdirSync(IMAGES_DIR).find(
    (name) => name.startsWith(`card_image-matlab-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'EEE02',
    slug: 'electric-vehicle-battery-management-charging-simulation-eee02',
    title: 'Electric Vehicle Battery Management & Charging System Simulation',
    technology: 'MATLAB, Simulink, Battery Management System (BMS), Power Electronics, EV Charging',
    short: 'A MATLAB Simulink simulation of an EV battery management and charging system with SOC, voltage, current, temperature and charging efficiency analysis.',
    abstract: `Electric vehicles depend on a battery management system to keep the pack safe, balanced and charged efficiently. This project develops and simulates an EV battery management and charging system in MATLAB Simulink. The model represents a battery pack made of series-connected cells together with measurement blocks for voltage, current and temperature, and a BMS controller that estimates State of Charge and monitors operating limits. A charging circuit with power electronics converts the supply to the appropriate charging profile, and the simulation records charging behaviour over time. Results include SOC progression, pack and cell voltages, charging current, temperature rise, charging time and efficiency under different load and environmental conditions. The BMS logic flags unsafe states such as over-voltage, excessive temperature or cell imbalance. Simulink scopes and plots present the simulated waveforms so operating decisions can be evaluated without physical hardware. The project demonstrates battery modelling, BMS control logic, charging profile design, safety monitoring and simulation-based performance analysis in a final-year power electronics context.`,
    introduction: `Battery safety and charging performance are central to electric vehicle design. This Simulink project models a battery pack, its management controller and the charging path so that SOC, voltage, current and temperature can be observed together. Simulation graphs show how the pack behaves during charging and where safety limits would be triggered.`,
    problem: `Building and testing a real EV battery pack is expensive and risky. Without a simulation environment, it is difficult to study how charging current, cell imbalance or temperature rise affect State of Charge and charging time. Designers also need a way to verify BMS protection logic before committing to hardware.`,
    existing: `Battery behaviour is often studied with isolated equations, spreadsheets or vendor-specific tools that do not show the complete charging system. Physical test benches require actual cells, chargers and safety equipment, which limits the range of conditions that can be explored safely and repeatedly.`,
    proposed: `The proposed Simulink model integrates a battery pack block, voltage/current/temperature sensing, a BMS controller and a power-electronic charging circuit. The BMS estimates SOC, checks cell balance and enforces voltage and temperature limits. Simulation scenarios vary charging rate, initial SOC and ambient temperature; scopes and logged data produce SOC curves, charging-time estimates, efficiency figures and safety flags. The model is organised into subsystems so cell count, charger parameters and threshold values can be changed without rebuilding the entire simulation. This provides a safe, repeatable platform for evaluating EV battery management and charging strategies.`,
    features: [
      'EV battery pack modelling in Simulink',
      'Battery voltage monitoring',
      'Battery current monitoring',
      'Temperature monitoring and safety limits',
      'State of Charge estimation',
      'Charging behaviour simulation',
      'Charging efficiency analysis',
      'Charging time estimation',
      'Cell balancing and BMS control logic',
      'Over-voltage and over-temperature alerts',
      'Simulation graphs and scope results',
      'Battery performance comparison across scenarios'
    ],
    modules: [
      'Battery Pack and Cell Subsystem Modelling',
      'Voltage, Current and Temperature Measurement Blocks',
      'State of Charge Estimation Logic',
      'Cell Balancing and Pack Protection Controller',
      'Power Electronics Charging Circuit',
      'Constant Current and Constant Voltage Charging Profile',
      'Safety Threshold and Fault Flag Generation',
      'Charging Efficiency and Time Calculation',
      'Simulink Scope and Graph Visualisation',
      'Scenario Configuration and Parameter Sweep',
      'Result Logging and Performance Comparison',
      'System Documentation and Validation'
    ],
    software: 'MATLAB, Simulink, Simscape Electrical or equivalent Simulink battery blocks, Signal Processing Toolbox, MATLAB scripting and Simulink scopes',
    hardware: 'PC or laptop with 8 GB RAM and a MATLAB/Simulink licence with power-system or Simscape blocks; no physical battery hardware required for simulation',
    image: 'ev-battery',
    featured: 0,
    price: 2899,
    original: 4499
  },
  {
    code: 'EEE03',
    slug: 'hybrid-solar-wind-renewable-smart-grid-integration-eee03',
    title: 'Hybrid Solar-Wind Energy Generation & Smart Grid Integration System',
    technology: 'MATLAB, Simulink, Renewable Energy, Solar PV, Wind Energy, Smart Grid, Power Electronics',
    short: 'A MATLAB Simulink model combining solar PV and wind generation with converters, load management and grid integration for renewable performance analysis.',
    abstract: `Solar and wind generation are individually intermittent, but their combined output can be smoother and more reliable. This project designs and simulates a hybrid renewable energy generation system that integrates a solar photovoltaic array and a wind energy converter into a common DC bus and a smart grid interface. MATLAB Simulink models represent PV panels with varying irradiance and temperature, a wind turbine with variable wind speed, and the power electronic converters that condition and combine their outputs. A controller manages power flow between sources, local loads and the grid, allocating generation according to availability and demand. The simulation examines voltage, current, generated power, energy efficiency and renewable utilisation under changing environmental conditions. Graphs compare PV and wind contribution, total generation, load coverage and grid exchange. The project demonstrates hybrid renewable modelling, converter control, load management and smart-grid integration while using only simulation, making it safe and repeatable for academic study.`,
    introduction: `A hybrid solar-wind system uses the strengths of two renewable sources to improve availability. This Simulink model combines a PV array and a wind turbine, conditions their outputs through power electronics and manages how the generated power serves loads or flows to the grid. Simulation results show how the system responds when sunlight or wind speed changes.`,
    problem: `A standalone solar or wind system can under-supply loads when its source is weak. Designing a reliable hybrid system requires understanding how both sources interact, how converters should be controlled and how excess or deficit power is handled by the grid. Physical experimentation with multiple renewable sources and grid connection is costly and safety-critical.`,
    existing: `Renewable energy studies often simulate a single source in isolation or use fixed input values that do not reflect real environmental variation. Grid interaction and load prioritisation are frequently omitted, leaving no clear picture of utilisation, efficiency or stability under changing conditions.`,
    proposed: `The proposed Simulink model contains a PV array block driven by irradiance and temperature profiles, a wind turbine block driven by variable wind speed, and DC-DC or AC-DC conversion stages connected to a common bus. A supervisory controller allocates available generation to local loads first and exchanges the remainder with the grid through an inverter interface. Simulink scopes and logged data present voltage, current, power from each source, total generation, load coverage, efficiency and renewable utilisation. Multiple environmental scenarios are simulated to compare performance. The model is modular so panel size, turbine rating, converter parameters and load profiles can be adjusted without redesigning the entire system.`,
    features: [
      'Solar PV array modeling with irradiance variation',
      'Wind energy conversion with variable wind speed',
      'Combined hybrid power generation model',
      'Power electronics converter simulation',
      'Common DC bus and grid interface',
      'Load management and priority allocation',
      'Grid import and export simulation',
      'Voltage, current and generated power analysis',
      'Energy efficiency and renewable utilisation metrics',
      'Performance under varying environmental conditions',
      'Simulation graphs and comparative results',
      'Modular Simulink subsystem design'
    ],
    modules: [
      'Solar PV Array Modelling with Environmental Inputs',
      'Wind Turbine and Generator Modelling',
      'DC-DC and AC-DC Converter Subsystems',
      'Common DC Link and Inverter Grid Interface',
      'Hybrid Power Combining Controller',
      'Load Demand and Priority Management',
      'Grid Import and Export Power Flow Logic',
      'Voltage, Current and Power Measurement Blocks',
      'Energy Efficiency and Utilisation Calculation',
      'Variable Irradiance and Wind Speed Scenarios',
      'Scope Graphs and Result Logging',
      'System Validation and Documentation'
    ],
    software: 'MATLAB, Simulink, Simscape Electrical or equivalent renewable energy blocks, MATLAB scripting, Simulink scopes and Signal Processing Toolbox',
    hardware: 'PC or laptop with 8 GB RAM and a MATLAB/Simulink licence with power-system or Simscape blocks; no physical panels, turbine or grid connection required for simulation',
    image: 'hybrid-renewable',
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
async function seedMatlabPowerProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [12]);
    if (category.length === 0 || category[0].slug !== 'eee-projects') {
      throw new Error('Expected category id 12 to match the category used by the existing EEE01 project.');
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
        12, // Same category as the existing EEE01 MATLAB-power row.
        'matlab-power', // Authoritative domain (domain id 10).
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
    console.log(`\nMATLAB & Power Electronics seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('MATLAB & Power Electronics seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedMatlabPowerProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedMatlabPowerProjects, projects };
