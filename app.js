let map;
let monumentos = [];
let markers = {};
let favorites = JSON.parse(localStorage.getItem('malaga_favorites')) || [];
let isLoggedIn = localStorage.getItem('malaga_logged_in') === 'true';

// Inicializar Mapa
document.addEventListener("DOMContentLoaded", () => {
    // Coordenadas centrales aproximadas de Málaga
    map = L.map('map').setView([36.7212, -4.4214], 14);
    
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors'
    }).addTo(map);

    updateAuthUI();
    fetchData();
});

// Fetch de datos
async function fetchData() {
    try {
        const response = await fetch('/api/monumentos');
        const data = await response.json();
        monumentos = data.features;
        renderApp();
    } catch (error) {
        Swal.fire('Error', 'No se pudieron cargar los datos.', 'error');
    }
}

// Renderizar Lista y Marcadores
function renderApp() {
    const listContainer = document.getElementById('poi-list');
    listContainer.innerHTML = '';
    
    monumentos.forEach(feature => {
        const id = feature.properties.ID;
        const nombre = feature.properties.NOMBRE;
        const direccion = feature.properties.DIRECCION ? feature.properties.DIRECCION.trim().toUpperCase() : '';
        
        const lat = feature.geometry.coordinates[1];
        const lng = feature.geometry.coordinates[0];
        
        // --- 1. Crear Marcadores ---
        if (!markers[id]) {
            const marker = L.marker([lat, lng]).addTo(map);
            marker.on('click', () => showDetails(id));
            markers[id] = marker;
        }

        // --- 2. Crear Elemento de Lista ---
        const isFav = favorites.includes(id);
        
        // Si es favorito, ponemos el corazón rojo, si no, gris
        const favColor = isFav ? 'text-danger' : 'text-secondary';
        
        // HTML del botón del corazón, solo se muestra si el usuario está logueado
        const favHtml = isLoggedIn 
            ? `<div class="mt-2">
                 <button class="btn btn-outline-secondary btn-sm px-3 py-1" onclick="toggleFavorite(event, ${id})">
                   <span class="${favColor}" style="font-size: 1.1rem; line-height: 1;">&hearts;</span>
                 </button>
               </div>` 
            : '';

        const listItem = document.createElement('a');
        listItem.href = '#';
        listItem.className = 'list-group-item list-group-item-action py-3';
        
        // Nueva estructura: todo apilado en columna (flex-column)
        listItem.innerHTML = `
            <div class="d-flex flex-column">
                <div style="font-size: 1.15rem; color: #212529;">${nombre}</div>
                <div class="text-muted mt-1" style="font-size: 0.75rem; letter-spacing: 0.5px;">${direccion}</div>
                ${favHtml}
            </div>
        `;
        
        // Evento para centrar el mapa y abrir modal al hacer clic en el item
        listItem.onclick = (e) => {
            e.preventDefault();
            map.setView([lat, lng], 18);
            showDetails(id);
        };
        
        listContainer.appendChild(listItem);
    });
}

// Mostrar Modal de Detalles con SweetAlert2
function showDetails(id) {
    const feature = monumentos.find(m => m.properties.ID === id);
    if (!feature) return;
    
    const props = feature.properties;
    Swal.fire({
        title: props.NOMBRE,
        html: `
            <p class="text-start"><strong>Dirección:</strong> ${props.DIRECCION || 'N/A'}</p>
            <p class="text-start"><strong>Descripción:</strong> ${props.DESCRIPCION || 'N/A'}</p>
        `,
        confirmButtonText: 'Cerrar'
    });
}

// Sistema de Favoritos
function toggleFavorite(event, id) {
    event.stopPropagation(); // Evitar que la lista haga click
    if (favorites.includes(id)) {
        favorites = favorites.filter(fav => fav !== id);
    } else {
        favorites.push(id);
    }
    localStorage.setItem('malaga_favorites', JSON.stringify(favorites));
    renderApp();
}

// Gestión de Sesión
function handleAuth() {
    if (isLoggedIn) {
        // Logout
        isLoggedIn = false;
        localStorage.setItem('malaga_logged_in', 'false');
        updateAuthUI();
        renderApp();
    } else {
        // Login
        Swal.fire({
            title: '<div style="text-align: left; font-size: 1.1rem; font-weight: 400;">Iniciar Sesión</div>',
            html: `
                <div style="text-align: left; margin-top: 10px;">
                    <label for="swal-user" style="font-size: 0.85rem; margin-bottom: 5px; display: block;">Usuario</label>
                    <input id="swal-user" class="form-control mb-3" type="text" value="admin">
                    
                    <label for="swal-pass" style="font-size: 0.85rem; margin-bottom: 5px; display: block;">Contraseña</label>
                    <input id="swal-pass" class="form-control" type="password">
                </div>
            `,
            showCloseButton: true,
            showCancelButton: true,
            confirmButtonText: 'Entrar',
            cancelButtonText: 'Cancelar',
            width: '450px',
            buttonsStyling: false,
            customClass: {
                popup: 'p-4 rounded-3',
                title: 'p-0 w-100 border-bottom pb-2 mb-2',
                closeButton: 'btn-close border-0 focus-ring',
                actions: 'w-100 justify-content-end mt-4 pt-2 border-top gap-2',
                confirmButton: 'btn btn-primary px-3',
                cancelButton: 'btn btn-secondary px-3'
            },
            focusConfirm: false,
            preConfirm: () => {
                const user = document.getElementById('swal-user').value;
                const pass = document.getElementById('swal-pass').value;
                
                if (user === 'admin' && pass === '1234') {
                    return true;
                } else {
                    Swal.fire({
                        icon: 'error',
                        title: 'Error',
                        text: 'Debes introducir usuario y contraseña correcto.',
                        confirmButtonText: 'OK',
                        confirmButtonColor: '#7a5af5'
                    }).then(() => {
                        handleAuth();
                    });
                    return false;
                }
            }
        }).then((result) => {
            if (result.isConfirmed) {
                isLoggedIn = true;
                localStorage.setItem('malaga_logged_in', 'true');
                
                // --- ALERTA DE ÉXITO ---
                Swal.fire({
                    icon: 'success',
                    title: 'Bienvenido, admin!',
                    showConfirmButton: false,
                    timer: 2000,
                    width: '450px',
                    padding: '2em 1em'
                });

                updateAuthUI();
                renderApp();
            }
        });
    }
}

function updateAuthUI() {
    const btn = document.getElementById('authBtn');
    btn.textContent = isLoggedIn ? 'Logout' : 'Login';
    btn.className = 'btn btn-secondary btn-sm text-white';
}