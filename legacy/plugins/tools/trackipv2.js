// DAFZZ BOT
import { isIPv4 } from 'node:net'
import { rbRun, rbRegister } from '../../lib/dinomd-shim.mjs'

const feature = async ({ rbG, rbLib }) => {
const isPublicIPv4 = ip => {
  const p = ip.split('.').map(Number);
  if (p.length !== 4 || p.some(n => !Number.isInteger(n) || n < 0 || n > 255)) return false;
  const [x, y] = p;
  return !(
    x === 0 || x === 10 || x === 127 ||
    (x === 100 && y >= 64 && y <= 127) ||
    (x === 169 && y === 254) ||
    (x === 172 && y >= 16 && y <= 31) ||
    (x === 192 && y === 168) ||
    (x === 198 && (y === 18 || y === 19)) ||
    x >= 224
  );
};

  const axios = (__m => __m.default ?? __m)((await import('axios')))

  let handler = async (m, {
      conn,
      sock,
      text,
      usedPrefix,
      command
  }) => {
      if (!text) {
          return m.reply(`📌 *Contoh penggunaan:*\n${usedPrefix + command} 103.217.224.106`);
      }

      const ipTarget = text.trim();
      const isIP = isIPv4(ipTarget);
      if (isIP && !isPublicIPv4(ipTarget)) return m.reply('ℹ️ IP tersebut adalah alamat private/khusus (LAN), bukan IP publik. Geolokasi ISP tidak tersedia untuk alamat ini. Coba gunakan IP publik.');
      if (!isIP) return m.reply('❌ *Format IP tidak valid!*');

      try {
          await m.reply('⏳ *Sedang mengambil informasi...*');
          const client = conn || sock;
          if (!client?.sendMessage) throw new Error('Koneksi WhatsApp tidak tersedia.');

          let ipData = await getIPData(ipTarget);

          const safe = (v) => v || '-';

          let mapLink = `https://www.openstreetmap.org/?mlat=${ipData.latitude}&mlon=${ipData.longitude}&zoom=12`;
          let mapThumbnail = `https://static-maps.yandex.ru/1.x/?ll=${ipData.longitude},${ipData.latitude}&size=450,450&z=12&l=map&pt=${ipData.longitude},${ipData.latitude},pm2rdl`;

          let formattedData = `
  🔍 *\`INFORMASI IP: ${ipTarget}\`*

  📟 *IP Address : ${safe(ipData.ip)}*
  📞 *Status : ${ipData.success ? 'Berhasil' : 'Gagal'}*
  📡 *Tipe IP : ${safe(ipData.type)}*
  📖 *Kontinen : ${safe(ipData.continent)} ${safe(ipData.continent_code)}*
  📀 *Negara : ${safe(ipData.country)} ${safe(ipData.country_code)}*
  📂 *Region : ${safe(ipData.region)} ${safe(ipData.region_code)}*
  📌 *Kota : ${safe(ipData.city)}*

  📍 *Koordinat*
  • Latitude : ${safe(ipData.latitude)}
  • Longitude : ${safe(ipData.longitude)}

  📬 *Uni Eropa : ${ipData.is_eu ? 'Ya' : 'Tidak'}*
  📎 *Kode Pos : ${safe(ipData.postal)}*
  ☎️ *Kode Panggilan : +${safe(ipData.calling_code)}*
  🏷️ *Ibu Kota : ${safe(ipData.capital)}*

  🧮 *\`Koneksi\`*
  💡 ASN : ${safe(ipData.connection?.asn)}
  🖥️ Org : ${safe(ipData.connection?.org)}
  📡 ISP : ${safe(ipData.connection?.isp)}
  💻 Domain : ${safe(ipData.connection?.domain)}

  ⏰ *\`Timezone\`*
  ⌨️ ID : ${safe(ipData.timezone?.id)}
  📅 Waktu : ${safe(ipData.timezone?.current_time)}

  📖 *Map :* ${mapLink}
  `.trim();

          if (Number.isFinite(Number(ipData.latitude)) && Number.isFinite(Number(ipData.longitude))) {
              await client.sendMessage(m.chat, {
                  location: {
                      degreesLatitude: ipData.latitude,
                      degreesLongitude: ipData.longitude
                  }
              }).catch(() => {});
          }

          await client.sendMessage(m.chat, {
              text: formattedData
          });

          if (ipData.flag?.img) {
              await client.sendMessage(m.chat, {
                  image: {
                      url: ipData.flag.img
                  },
                  caption: `🏳️ ${safe(ipData.country)}`
              }).catch(() => {});
          }
      } catch (err) {
          console.error(err);
          m.reply(`❌ *Error:* ${err.message}`);
      }
  };

  handler.help = ['trackipv2'];
  handler.tags = ['tools']
  handler.command = ['trackipv2']
  handler.premium = true;
  handler.limit = true;
  handler.register = true;

  async function getIPData(ip) {
      const geoKey = process.env.IPGEOLOCATION_API_KEY?.trim();
      if (geoKey) {
          try {
              const response = await axios.get('https://api.ipgeolocation.io/v3/ipgeo', {
                  params: { apiKey: geoKey, ip },
                  timeout: 10000
              });
              const data = response.data || {};
              const loc = data.location || {};
              const meta = data.country_metadata || {};
              const asn = data.asn || {};
              const company = data.company || {};
              const tz = data.time_zone || {};
              if (data.ip) {
                  return {
                      ip: data.ip,
                      success: true,
                      type: 'ipv4',
                      continent: loc.continent_name,
                      continent_code: loc.continent_code,
                      country: loc.country_name,
                      country_code: loc.country_code2,
                      flag: { img: loc.country_flag || (loc.country_code2 ? `https://flagcdn.com/w320/${loc.country_code2.toLowerCase()}.png` : '') },
                      region: loc.state_prov,
                      region_code: loc.state_code,
                      city: loc.city,
                      latitude: Number(loc.latitude),
                      longitude: Number(loc.longitude),
                      is_eu: Boolean(loc.is_eu),
                      postal: loc.zipcode,
                      calling_code: meta.calling_code || '',
                      capital: loc.country_capital,
                      borders: '',
                      connection: {
                          asn: asn.as_number || '',
                          org: asn.organization || company.name || '',
                          isp: company.name || asn.organization || '',
                          domain: asn.domain || company.domain || ''
                      },
                      timezone: {
                          id: tz.name || '',
                          current_time: tz.current_time || ''
                      }
                  };
              }
          } catch (error) {
              console.warn('[TRACKIPV2] IPGeolocation provider failed:', error.response?.status || error.message);
          }
      }
      const normalizeIPAPI = data => ({
          ip: data.query,
          success: true,
          type: 'ipv4',
          continent: data.continent,
          continent_code: '',
          country: data.country,
          country_code: data.countryCode,
          flag: {
              img: data.countryCode ? `https://flagcdn.com/w320/${data.countryCode.toLowerCase()}.png` : ''
          },
          region: data.regionName,
          region_code: data.region,
          city: data.city,
          latitude: data.lat,
          longitude: data.lon,
          is_eu: false,
          postal: data.zip,
          calling_code: '',
          capital: '',
          borders: '',
          connection: {
              asn: '',
              org: data.org,
              isp: data.isp,
              domain: ''
          },
          timezone: {
              id: data.timezone,
              current_time: ''
          }
      });

      try {
          const res = await axios.get(`https://ipwho.is/${ip}`, { timeout: 8000 });
          if (res.data?.success === true && res.data.ip) return res.data;
      } catch {}

      try {
          const res = await axios.get(`https://ipapi.co/${ip}/json/`, { timeout: 8000 });
          if (res.data?.ip && !res.data?.error) {
              return {
                  ip: res.data.ip,
                  success: true,
                  type: res.data.version || 'ipv4',
                  country: res.data.country_name,
                  country_code: res.data.country_code,
                  flag: { img: res.data.country_code ? `https://flagcdn.com/w320/${res.data.country_code.toLowerCase()}.png` : '' },
                  region: res.data.region,
                  region_code: res.data.region_code,
                  city: res.data.city,
                  latitude: res.data.latitude,
                  longitude: res.data.longitude,
                  is_eu: false,
                  postal: res.data.postal,
                  calling_code: res.data.country_calling_code,
                  capital: res.data.country_capital,
                  borders: '',
                  connection: { asn: res.data.asn, org: res.data.org, isp: res.data.org, domain: '' },
                  timezone: { id: res.data.timezone, current_time: '' }
              };
          }
      } catch {}

      try {
          // Endpoint gratis ip-api.com hanya mendukung HTTP, bukan HTTPS.
          const res = await axios.get(`http://ip-api.com/json/${ip}`, { timeout: 8000 });
          if (res.data?.status === 'success' && res.data.query) return normalizeIPAPI(res.data);
      } catch {}

      throw new Error('Semua API IP gagal (provider menolak request atau sedang membatasi akses).');
  }
  return handler
}

rbRegister("tools/trackipv2", feature)

let handler = (m, ctx) => rbRun("tools/trackipv2", m, ctx)

handler.command = ['trackipv2']
handler.help = ["trackipv2"]
handler.tags = ['tools']
handler.premium = true

export default handler
