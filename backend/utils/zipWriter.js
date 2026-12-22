const zlib = require('zlib');

// Minimal, dependency-free ZIP writer. It creates a genuine PKZIP archive using
// the DEFLATE method so that aggregated project files can be delivered without
// adding a native/npm dependency to the backend.

const CRC_TABLE = (() => {
  const table = new Uint32Array(256);
  for (let n = 0; n < 256; n += 1) {
    let c = n;
    for (let k = 0; k < 8; k += 1) {
      c = (c & 1) ? (0xedb88320 ^ (c >>> 1)) : (c >>> 1);
    }
    table[n] = c >>> 0;
  }
  return table;
})();

const crc32 = (buffer) => {
  let crc = 0xffffffff;
  for (let i = 0; i < buffer.length; i += 1) {
    crc = CRC_TABLE[(crc ^ buffer[i]) & 0xff] ^ (crc >>> 8);
  }
  return (crc ^ 0xffffffff) >>> 0;
};

const dosDateTime = (date) => {
  const time = ((date.getHours() & 0x1f) << 11)
    | ((date.getMinutes() & 0x3f) << 5)
    | (Math.floor(date.getSeconds() / 2) & 0x1f);
  const year = Math.max(1980, date.getFullYear());
  const day = (((year - 1980) & 0x7f) << 9)
    | (((date.getMonth() + 1) & 0x0f) << 5)
    | (date.getDate() & 0x1f);
  return { time, day };
};

// Normalise archive entry names so a stored file path can never escape the ZIP.
const safeEntryName = (name) => {
  let value = String(name || 'file').replace(/\\/g, '/');
  value = value.replace(/^[a-zA-Z]:/, '').replace(/^\/+/, '');
  value = value.split('/').filter((part) => part && part !== '.' && part !== '..').join('/');
  return value || 'file';
};

/**
 * @param {Array<{name: string, data: Buffer}>} entries
 * @returns {Buffer} complete ZIP archive
 */
const buildZip = (entries) => {
  if (!Array.isArray(entries) || entries.length === 0) {
    throw new Error('Cannot build an empty ZIP archive.');
  }

  const localParts = [];
  const centralParts = [];
  const usedNames = new Set();
  const { time, day } = dosDateTime(new Date());
  let offset = 0;

  entries.forEach((entry) => {
    const name = safeEntryName(entry.name);
    let uniqueName = name;
    let counter = 1;
    while (usedNames.has(uniqueName.toLowerCase())) {
      const dot = name.lastIndexOf('.');
      uniqueName = dot > 0
        ? `${name.slice(0, dot)}-${counter}${name.slice(dot)}`
        : `${name}-${counter}`;
      counter += 1;
    }
    usedNames.add(uniqueName.toLowerCase());

    const nameBuffer = Buffer.from(uniqueName, 'utf8');
    const raw = Buffer.isBuffer(entry.data) ? entry.data : Buffer.from(String(entry.data ?? ''), 'utf8');
    if (raw.length > 0xffffffff) throw new Error(`File is too large for a ZIP archive: ${uniqueName}`);

    const compressed = zlib.deflateRawSync(raw, { level: 6 });
    const checksum = crc32(raw);
    const flags = 0x0800; // UTF-8 filenames

    const local = Buffer.alloc(30);
    local.writeUInt32LE(0x04034b50, 0);
    local.writeUInt16LE(20, 4);  // version needed
    local.writeUInt16LE(flags, 6);
    local.writeUInt16LE(8, 8);   // DEFLATE
    local.writeUInt16LE(time, 10);
    local.writeUInt16LE(day, 12);
    local.writeUInt32LE(checksum, 14);
    local.writeUInt32LE(compressed.length, 18);
    local.writeUInt32LE(raw.length, 22);
    local.writeUInt16LE(nameBuffer.length, 26);
    local.writeUInt16LE(0, 28);

    const central = Buffer.alloc(46);
    central.writeUInt32LE(0x02014b50, 0);
    central.writeUInt16LE(20, 4);  // version made by
    central.writeUInt16LE(20, 6);  // version needed
    central.writeUInt16LE(flags, 8);
    central.writeUInt16LE(8, 10);
    central.writeUInt16LE(time, 12);
    central.writeUInt16LE(day, 14);
    central.writeUInt32LE(checksum, 16);
    central.writeUInt32LE(compressed.length, 20);
    central.writeUInt32LE(raw.length, 24);
    central.writeUInt16LE(nameBuffer.length, 28);
    central.writeUInt16LE(0, 30);  // extra
    central.writeUInt16LE(0, 32);  // comment
    central.writeUInt16LE(0, 34);  // disk start
    central.writeUInt16LE(0, 36);  // internal attributes
    central.writeUInt32LE(0, 38);  // external attributes
    central.writeUInt32LE(offset, 42);

    localParts.push(local, nameBuffer, compressed);
    centralParts.push(central, nameBuffer);
    offset += local.length + nameBuffer.length + compressed.length;
  });

  const centralSize = centralParts.reduce((sum, buffer) => sum + buffer.length, 0);
  const end = Buffer.alloc(22);
  end.writeUInt32LE(0x06054b50, 0);
  end.writeUInt16LE(0, 4);
  end.writeUInt16LE(0, 6);
  end.writeUInt16LE(entries.length, 8);
  end.writeUInt16LE(entries.length, 10);
  end.writeUInt32LE(centralSize, 12);
  end.writeUInt32LE(offset, 16);
  end.writeUInt16LE(0, 20);

  return Buffer.concat([...localParts, ...centralParts, end]);
};

module.exports = { buildZip };
