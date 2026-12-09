const SUPABASE_URL = 'https://jqpbotzeqejgcfikapia.supabase.co';
const SUPABASE_KEY = 'sb_publishable_-zFJIETOj_XOq2NUhbfG3w_1RvYEXXa';

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY);

let rolActual = 'admin'; // 'admin' | 'vet' | 'recepcion'

document.getElementById('cita-fecha').valueAsDate = new Date();
cargarDatos();

function cambiarRol(nuevoRol) {
  rolActual = nuevoRol;

  document.querySelectorAll('.rol-btn').forEach(btn => {
    btn.className = 'rol-btn text-teal-100 py-1.5 rounded-md';
  });
  document.getElementById(`btn-${nuevoRol}`).className =
    'rol-btn bg-white text-teal-900 py-1.5 rounded-md shadow font-bold';

  const nombres = { admin: 'Admin', vet: 'Veterinario', recepcion: 'Recepción' };
  document.getElementById('badge-rol').textContent = `Rol: ${nombres[nuevoRol]}`;

  const puedeCrear = rolActual === 'admin' || rolActual === 'recepcion';
  document.getElementById('form-cita').style.display = puedeCrear ? 'block' : 'none';
  document.getElementById('form-mascota').style.display = puedeCrear ? 'block' : 'none';

  cargarDatos();
}

function verTab(tab) {
  const esCitas = tab === 'citas';

  document.getElementById('sec-citas').classList.toggle('hidden', !esCitas);
  document.getElementById('sec-mascotas').classList.toggle('hidden', esCitas);

  document.getElementById('tab-citas').className = esCitas
    ? 'flex-1 py-2 border-b-2 border-teal-600 text-teal-700 font-semibold'
    : 'flex-1 py-2 border-b-2 border-transparent text-slate-500 font-semibold';

  document.getElementById('tab-mascotas').className = !esCitas
    ? 'flex-1 py-2 border-b-2 border-teal-600 text-teal-700 font-semibold'
    : 'flex-1 py-2 border-b-2 border-transparent text-slate-500 font-semibold';
}

async function cargarDatos() {
  await Promise.all([cargarCitas(), cargarMascotas()]);
}

async function cargarCitas() {
  const { data, error } = await db.from('citas').select('*').order('id', { ascending: false });
  const contenedor = document.getElementById('lista-citas');
  if (error) {
    contenedor.innerHTML = `<p class="text-red-500 text-sm">Error: ${error.message}</p>`;
    return;
  }

  if (!data.length) {
    contenedor.innerHTML = `<p class="text-center text-sm text-slate-400">No hay citas registradas.</p>`;
    return;
  }

  contenedor.innerHTML = data.map(c => {
    const atendida = c.estado === 'Atendida';
    const puedeAtender = rolActual === 'admin' || rolActual === 'vet';
    const puedeBorrar = rolActual === 'admin';

    return `
      <div class="bg-white p-4 rounded-xl shadow-sm border-l-4 ${atendida ? 'border-emerald-500' : 'border-amber-400'}">
        <div class="flex justify-between items-start">
          <div>
            <h3 class="font-bold text-slate-800">${c.mascota_nombre} <span class="text-xs font-normal text-slate-500">(${c.dueno_nombre})</span></h3>
            <p class="text-sm text-slate-600 mt-0.5">Motivo: <strong>${c.motivo}</strong></p>
            <p class="text-xs text-slate-400 mt-0.5">Fecha: ${c.fecha}</p>
          </div>
          <span class="text-xs px-2 py-0.5 rounded-full font-semibold ${atendida ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}">
            ${c.estado}
          </span>
        </div>

        ${c.notas_vet ? `<p class="mt-2 text-xs bg-slate-50 p-2 rounded border text-slate-700">🩺 <strong>Nota:</strong> ${c.notas_vet}</p>` : ''}

        <div class="mt-3 flex gap-2 justify-end">
          ${puedeAtender ? `
            <button onclick="atenderCita(${c.id}, '${c.notas_vet || ''}')" class="text-xs bg-teal-50 text-teal-700 border border-teal-200 px-3 py-1.5 rounded-lg font-medium">
              ${atendida ? 'Editar Nota' : '✓ Atender'}
            </button>` : ''}
          ${puedeBorrar ? `
            <button onclick="borrarCita(${c.id})" class="text-xs bg-red-50 text-red-600 px-2.5 py-1.5 rounded-lg">
              🗑️
            </button>` : ''}
        </div>
      </div>
    `;
  }).join('');
}

async function cargarMascotas() {
  const { data, error } = await db.from('mascotas').select('*').order('id', { ascending: false });
  const contenedor = document.getElementById('lista-mascotas');
  if (error) {
    contenedor.innerHTML = `<p class="text-red-500 text-sm">Error: ${error.message}</p>`;
    return;
  }

  if (!data.length) {
    contenedor.innerHTML = `<p class="text-center text-sm text-slate-400">No hay mascotas registradas.</p>`;
    return;
  }

  contenedor.innerHTML = data.map(m => `
    <div class="bg-white p-3.5 rounded-xl shadow-sm flex justify-between items-center">
      <div>
        <p class="font-bold text-slate-800">${m.nombre} <span class="text-xs bg-slate-100 px-2 py-0.5 rounded text-slate-600">${m.especie}</span></p>
        <p class="text-xs text-slate-500">Dueño: ${m.dueno} ${m.telefono ? `• 📞 ${m.telefono}` : ''}</p>
      </div>
      ${rolActual === 'admin' ? `<button onclick="borrarMascota(${m.id})" class="text-xs text-red-500 p-2">🗑️</button>` : ''}
    </div>
  `).join('');
}

async function crearCita(e) {
  e.preventDefault();
  const nueva = {
    mascota_nombre: document.getElementById('cita-mascota').value,
    dueno_nombre: document.getElementById('cita-dueno').value,
    motivo: document.getElementById('cita-motivo').value,
    fecha: document.getElementById('cita-fecha').value,
  };
  await db.from('citas').insert([nueva]);
  e.target.reset();
  document.getElementById('cita-fecha').valueAsDate = new Date();
  cargarCitas();
}

async function atenderCita(id, notaActual) {
  const nota = prompt('Diagnóstico o notas de atención:', notaActual);
  if (nota === null) return;
  await db.from('citas').update({ estado: 'Atendida', notas_vet: nota }).eq('id', id);
  cargarCitas();
}

async function borrarCita(id) {
  if (!confirm('¿Eliminar esta cita?')) return;
  await db.from('citas').delete().eq('id', id);
  cargarCitas();
}

async function crearMascota(e) {
  e.preventDefault();
  const nueva = {
    nombre: document.getElementById('masc-nombre').value,
    especie: document.getElementById('masc-especie').value,
    dueno: document.getElementById('masc-dueno').value,
    telefono: document.getElementById('masc-tel').value,
  };
  await db.from('mascotas').insert([nueva]);
  e.target.reset();
  cargarMascotas();
}

async function borrarMascota(id) {
  if (!confirm('¿Eliminar esta mascota?')) return;
  await db.from('mascotas').delete().eq('id', id);
  cargarMascotas();
}
