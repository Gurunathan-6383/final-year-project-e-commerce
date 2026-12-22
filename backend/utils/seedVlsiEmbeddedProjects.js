/**
 * Idempotent seed for exactly three additional VLSI & Embedded Systems
 * projects.
 *
 * Safety rules:
 *  - Inserts only. Existing projects are never updated or deleted.
 *  - Skips any code/slug/title that already exists, so the script can be re-run.
 *  - Uses the existing VLSI & Embedded Systems domain (id 9,
 *    slug `vlsi-embedded`). Like the existing VLSI01 row, these projects use
 *    category id 9; the authoritative domain is stored in `domain_slug`.
 *  - Explicitly refuses to re-add the existing DSP/FPGA project title.
 *  - Resolves card images at runtime so image-format changes cannot leave a
 *    broken `/uploads/images/...` link behind.
 */
const fs = require('fs');
const path = require('path');
const pool = require('../config/db');

const { UPLOAD_ROOT } = require('../config/uploads');
const IMAGES_DIR = path.join(UPLOAD_ROOT, 'images');

const FORBIDDEN_TITLES = [
  'FPGA-Based Real-Time Digital Signal Processing System',
  'Design and FPGA Implementation of Low-Power 128-Bit AES Cryptographic Accelerator'
];

const findCardImage = (key) => {
  const match = fs.readdirSync(IMAGES_DIR).find(
    (name) => name.startsWith(`card_image-vlsi-${key}.`) && /\.(png|jpe?g|webp|gif|svg)$/i.test(name)
  );
  if (!match) {
    console.warn(`[seed] Missing generated card image for "${key}" in ${IMAGES_DIR}; skipping image.`);
    return null;
  }
  return `/uploads/images/${match}`;
};

const projects = [
  {
    code: 'VLSI02',
    slug: 'arm-based-smart-industrial-monitoring-control-system-vlsi02',
    title: 'ARM-Based Smart Industrial Monitoring & Control System',
    technology: 'ARM Cortex Microcontroller, Embedded C, Sensors, UART, SPI, I2C, Embedded Systems',
    short: 'An ARM Cortex embedded platform that acquires temperature, pressure and vibration sensor data, controls actuators and raises alerts for abnormal industrial conditions.',
    abstract: `Industrial equipment must be monitored continuously to detect abnormal operating conditions before they become failures. This project develops an ARM-based embedded monitoring and control system that collects temperature, pressure and vibration readings from multiple sensors using UART, SPI and I2C interfaces. An ARM Cortex microcontroller runs real-time Embedded C firmware that samples sensors, filters readings, compares them with configured thresholds and drives control outputs through relay or actuator interfaces. When a reading exceeds its safe range, the system generates an alert and activates the appropriate control response. Serial monitoring displays live values and event logs. The project evaluates response time, alert accuracy, sensor reliability and control behaviour under normal and abnormal conditions. It demonstrates real-time data acquisition, multi-protocol sensor communication, threshold-based decision making and dependable embedded control suitable for an industrial monitoring use case.`,
    introduction: `An industrial monitoring node must combine sensing, communication and control in a single reliable embedded unit. This project uses an ARM Cortex microcontroller to gather temperature, pressure and vibration data, display live measurements and trigger alerts or control actions when limits are crossed. The design focuses on practical real-time behaviour rather than cloud infrastructure.`,
    problem: `Many industrial machines are still checked manually or monitored with single-purpose meters. Faults such as overheating, pressure deviation or excessive vibration may be noticed late. A low-cost embedded node that combines multiple sensor inputs, automatic alerts and control output can improve response time, but it must handle different communication protocols and operate predictably.`,
    existing: `Existing setups often use separate analogue meters or isolated sensor modules with no common controller. Readings are checked manually, thresholds are not enforced automatically and there is no unified event record. Where monitoring exists, it may rely on a single protocol and cannot easily expand to additional sensors or control outputs.`,
    proposed: `The proposed system centres on an ARM Cortex microcontroller running Embedded C firmware. Temperature, pressure and vibration sensors are connected through I2C, SPI or UART depending on the module. A scheduler samples each sensor at defined intervals, applies simple filtering and compares values with configurable thresholds. A relay or actuator driver provides automated control when an abnormal reading is detected, while UART logs live values and alert events. The firmware includes status indicators, sensor fault detection and a threshold table that can be adjusted without rewriting the control loop. Tests record response time, repeated sampling stability, alert correctness and behaviour under simulated fault conditions. The result is a compact, expandable industrial monitoring and control prototype.`,
    features: [
      'Real-time temperature sensor acquisition',
      'Real-time pressure sensor acquisition',
      'Vibration sensor monitoring',
      'UART, SPI and I2C sensor communication',
      'Configurable threshold-based alert generation',
      'Automated relay or actuator control',
      'Live serial monitoring of sensor values',
      'Sensor fault and out-of-range detection',
      'Simple filtering for stable readings',
      'Event logging for alert conditions',
      'Response time and reliability evaluation',
      'Modular Embedded C firmware design'
    ],
    modules: [
      'ARM Cortex Microcontroller Initialisation',
      'Clock, GPIO and Peripheral Configuration',
      'I2C Temperature Sensor Interface',
      'SPI Pressure Sensor Interface',
      'UART Vibration Sensor Interface',
      'Sensor Sampling and Filtering Scheduler',
      'Threshold Configuration and Comparison Logic',
      'Alert Generation and Status Indication',
      'Relay and Actuator Control Driver',
      'Serial Monitoring and Event Logging',
      'Fault Detection and Recovery Handling',
      'System Response and Reliability Testing'
    ],
    software: 'Embedded C, ARM Cortex development environment such as Keil MDK, STM32CubeIDE or MCUXpresso, serial terminal, logic analyser software and optional UML or flowchart documentation tools',
    hardware: 'ARM Cortex microcontroller board, temperature sensor, pressure sensor, vibration sensor, relay or actuator module, LEDs or buzzer for alerts, USB-UART adapter, regulated power supply, connecting wires and a PC for programming and monitoring',
    image: 'arm-industrial',
    featured: 0,
    price: 3499,
    original: 5499
  },
  {
    code: 'VLSI03',
    slug: 'low-power-vlsi-design-power-optimization-analysis-system-vlsi03',
    title: 'Low-Power VLSI Design & Power Optimization Analysis System',
    technology: 'Verilog, VLSI, CMOS, RTL Design, ASIC, Cadence',
    short: 'A Verilog RTL design flow that applies clock gating, logic optimisation and switching activity reduction, then analyses power, timing, area and circuit performance.',
    abstract: `Power consumption is a primary constraint in modern VLSI and ASIC design. This project designs a low-power digital circuit using Verilog RTL and analyses the effect of optimisation techniques on power, delay and area. The baseline design is implemented at register-transfer level and synthesised using a Cadence design flow. Clock gating is introduced to disable unused registers, logic optimisation removes redundant operations, and switching activity reduction lowers unnecessary transitions. Simulation and synthesis results are compared for dynamic power, timing delay, area utilisation and overall circuit performance. Testbenches verify functional equivalence before and after optimisation so that power savings do not change behaviour. The project demonstrates a complete RTL-to-analysis workflow, including waveform verification, synthesis reporting and interpretation of trade-offs. Results show how low-power techniques can reduce energy while maintaining timing closure and acceptable silicon area.`,
    introduction: `Lowering power in a digital circuit requires decisions at RTL, not only at the physical level. This project implements a Verilog design, applies clock gating and switching reduction, and compares synthesis reports for power, timing and area. Functional simulation confirms that optimisation preserves the intended behaviour.`,
    problem: `A functionally correct RTL design can still consume unnecessary power because of idle registers, redundant logic and frequent signal transitions. Without systematic analysis, designers cannot tell whether a power optimisation improves the design or simply shifts the cost into higher delay or area. A repeatable simulation and synthesis comparison is needed.`,
    existing: `Academic designs are often verified only for functional correctness. Power, timing and area are either ignored or treated as separate final checks. When optimisation is attempted, results may not be compared against a baseline, making it difficult to prove the benefit of clock gating or logic restructuring.`,
    proposed: `The proposed flow begins with a parameterised Verilog RTL block and a self-checking testbench. After functional verification, the design is synthesised in Cadence to obtain baseline power, timing and area reports. Optimised versions then add clock gating for idle datapath registers, restructure logic to remove redundant computations and reduce switching activity through enable-controlled signals. Each version is simulated and synthesised under the same constraints. Reports are tabulated to compare dynamic power, cell area, critical path delay and switching activity. Functional equivalence is checked across all versions. The final analysis identifies which techniques give the best power reduction without unacceptable timing or area penalty, producing a documented low-power VLSI case study.`,
    features: [
      'Verilog RTL implementation of the baseline circuit',
      'Functional testbench and waveform verification',
      'Clock gating for idle register blocks',
      'Logic optimisation and redundancy removal',
      'Switching activity reduction techniques',
      'Cadence synthesis and reporting flow',
      'Dynamic power consumption analysis',
      'Critical path timing delay analysis',
      'Area utilisation comparison',
      'Functional equivalence checking after optimisation',
      'Baseline versus optimised result tables',
      'Power, timing and area trade-off evaluation'
    ],
    modules: [
      'Design Specification and Power Budget Definition',
      'Verilog RTL Module Development',
      'Self-Checking Testbench and Simulation',
      'Cadence Synthesis Setup and Constraints',
      'Baseline Power, Timing and Area Report Generation',
      'Clock Gating Insertion and Verification',
      'Logic Optimisation and Resource Sharing',
      'Switching Activity Reduction and Enable Logic',
      'Post-Optimisation Functional Equivalence Check',
      'Power Report Comparison and Analysis',
      'Timing and Area Trade-off Evaluation',
      'Documentation of Low-Power Design Recommendations'
    ],
    software: 'Verilog HDL, Cadence Genus or Innovus design flow, Cadence simulator or equivalent Verilog simulator, waveform viewer, synthesis constraint scripts, spreadsheet or plotting tool for report comparison',
    hardware: 'PC or workstation with 16 GB RAM and a Cadence licence or university EDA access; no custom board is required because the design is validated through simulation and synthesis reports',
    image: 'low-power',
    featured: 0,
    price: 3799,
    original: 5999
  },
  {
    code: 'VLSI04',
    slug: 'fpga-based-hardware-acceleration-image-processing-system-vlsi04',
    title: 'FPGA-Based Hardware Acceleration for Image Processing System',
    technology: 'FPGA, Verilog, VHDL, Xilinx Vivado, Image Processing, RTL Design',
    short: 'An FPGA image-processing accelerator with RTL modules for grayscale conversion, filtering, edge detection and noise reduction, validated for latency, throughput and resource use.',
    abstract: `Software image processing can be too slow for real-time pipelines when many pixels must be processed every frame. This project implements an FPGA-based hardware accelerator for common image operations using Verilog and VHDL RTL modules. The pipeline converts input images to grayscale, applies filtering, performs edge detection and reduces noise through parallel hardware stages. Each module is simulated and verified individually before integration into a streaming processing path. The complete design is implemented in Xilinx Vivado, where timing, resource utilisation and power reports are collected. Processed outputs are compared with software reference results to confirm visual and numerical correctness. Performance is measured using processing latency, frame throughput, LUT and BRAM utilisation, and speed-up over a software baseline. The project demonstrates how parallelism, pipelining and fixed-point arithmetic can accelerate image processing while maintaining acceptable hardware cost.`,
    introduction: `FPGAs are well suited to image processing because pixel operations can run in parallel. This project builds an RTL pipeline for grayscale conversion, filtering, edge detection and noise reduction, then measures how the hardware implementation compares with software in latency, throughput and resource usage.`,
    problem: `General-purpose processors execute image operations sequentially and may struggle with high frame rates or large images. A hardware accelerator can improve throughput, but the design must balance parallelism with FPGA resources and must preserve output quality. Verification is also harder because RTL timing and data flow must be checked alongside image correctness.`,
    existing: `Software image processing libraries are easy to use but may not meet deterministic real-time requirements. Existing FPGA examples often implement only one operation, such as edge detection, without a complete pipeline or a direct comparison against software. Resource utilisation and latency are not always reported clearly.`,
    proposed: `The proposed system implements a modular RTL pipeline in Verilog and VHDL. An input image stream is converted to grayscale, passed through a configurable filter, processed by a Sobel-style edge detector and cleaned with a noise-reduction stage. Line buffers and valid-data signalling keep the pipeline synchronized. Each module is verified with a testbench and reference image data, then integrated in Xilinx Vivado for synthesis and implementation. The design is validated using simulated images and, where a board is available, can be demonstrated on an FPGA development kit with video or stored-image input. Reports capture latency, throughput, LUT, flip-flop and BRAM utilisation. Software reference results are compared with hardware outputs to confirm accuracy and quantify speed-up.`,
    features: [
      'FPGA RTL accelerator architecture',
      'Grayscale conversion module',
      'Configurable image filtering module',
      'Edge detection hardware module',
      'Noise reduction module',
      'Streaming pixel pipeline with line buffers',
      'Verilog and VHDL module simulation',
      'Xilinx Vivado synthesis and implementation',
      'Software versus hardware output comparison',
      'Latency and throughput measurement',
      'LUT, flip-flop and BRAM utilisation analysis',
      'Speed-up analysis over software processing'
    ],
    modules: [
      'Image Input and Pixel Stream Formatting',
      'Grayscale Conversion RTL Module',
      'Line Buffer and Window Generation',
      'Configurable Filter and Smoothing Module',
      'Sobel-Style Edge Detection Module',
      'Noise Reduction and Threshold Module',
      'Output Image Reconstruction and Writeback',
      'Module-Level Verilog and VHDL Testbenches',
      'Full Pipeline Integration and Verification',
      'Vivado Synthesis, Place and Route',
      'Timing, Resource and Power Report Analysis',
      'Software Baseline Comparison and Documentation'
    ],
    software: 'Verilog HDL, VHDL, Xilinx Vivado, Vivado Simulation or ModelSim, Python with OpenCV or MATLAB for reference image processing, waveform viewer and report analysis tools',
    hardware: 'PC or workstation with 16 GB RAM and Xilinx Vivado installed; optional Xilinx FPGA development board with video or storage interface for board-level demonstration',
    image: 'fpga-image',
    featured: 0,
    price: 3999,
    original: 6499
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
async function seedVlsiEmbeddedProjects() {
  const connection = await pool.getConnection();
  let inserted = 0;
  let skipped = 0;

  try {
    await connection.beginTransaction();

    const [category] = await connection.execute('SELECT id, slug FROM categories WHERE id = ?', [9]);
    if (category.length === 0 || category[0].slug !== 'vlsi-projects') {
      throw new Error('Expected category id 9 to match the category used by the existing VLSI01 project.');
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
        9, // Same category as the existing VLSI01 VLSI-embedded row.
        'vlsi-embedded', // Authoritative domain (domain id 9).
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
    console.log(`\nVLSI & Embedded Systems seed complete: ${inserted} inserted, ${skipped} skipped (already present).`);
    return { inserted, skipped };
  } catch (error) {
    await connection.rollback();
    console.error('VLSI & Embedded Systems seed failed; no changes were committed.', error);
    throw error;
  } finally {
    connection.release();
  }
}

if (require.main === module) {
  seedVlsiEmbeddedProjects()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedVlsiEmbeddedProjects, projects };
