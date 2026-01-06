// Service Worker para FerreEléctrica Yandrami
const CACHE_NAME = 'ferre-yandrami-v3';
const urlsToCache = [
  '/',
  '/index.html',
  'https://cdnjs.cloudflare.com/ajax/libs/font-awesome/6.4.0/css/all.min.css',
  'https://fonts.googleapis.com/css2?family=Poppins:wght@400;500;600;700&family=Rajdhani:wght@600;700&display=swap',
  'https://img.icons8.com/color/96/000000/electrical.png',
  'https://img.icons8.com/color/144/000000/electrical.png',
  'https://img.icons8.com/color/192/000000/electrical.png',
  'https://img.icons8.com/color/512/000000/electrical.png'
];

// Instalar Service Worker
self.addEventListener('install', event => {
  console.log('🛠️ Service Worker instalándose...');
  event.waitUntil(
    caches.open(CACHE_NAME)
      .then(cache => {
        console.log('📦 Cache abierto, agregando archivos...');
        return cache.addAll(urlsToCache);
      })
      .then(() => {
        console.log('✅ Todos los recursos cacheados');
        return self.skipWaiting();
      })
      .catch(err => {
        console.error('❌ Error al cachear recursos:', err);
      })
  );
});

// Activar Service Worker
self.addEventListener('activate', event => {
  console.log('⚡ Service Worker activado');
  event.waitUntil(
    caches.keys().then(cacheNames => {
      return Promise.all(
        cacheNames.map(cacheName => {
          if (cacheName !== CACHE_NAME) {
            console.log('🗑️ Eliminando cache viejo:', cacheName);
            return caches.delete(cacheName);
          }
        })
      );
    }).then(() => {
      console.log('✅ Service Worker listo para controlar clientes');
      return self.clients.claim();
    })
  );
});

// Interceptar solicitudes
self.addEventListener('fetch', event => {
  // Excluir solicitudes de analytics y APIs externas
  if (event.request.url.includes('google-analytics') || 
      event.request.url.includes('api.') ||
      event.request.method !== 'GET') {
    return;
  }

  event.respondWith(
    caches.match(event.request)
      .then(response => {
        // Cache hit - devolver respuesta del cache
        if (response) {
          console.log('📦 Sirviendo desde cache:', event.request.url);
          return response;
        }

        // No está en cache, hacer fetch
        console.log('🌐 Haciendo fetch a:', event.request.url);
        return fetch(event.request)
          .then(response => {
            // Verificar si la respuesta es válida
            if (!response || response.status !== 200 || response.type !== 'basic') {
              return response;
            }

            // Clonar la respuesta
            const responseToCache = response.clone();

            // Agregar al cache
            caches.open(CACHE_NAME)
              .then(cache => {
                cache.put(event.request, responseToCache);
                console.log('💾 Guardado en cache:', event.request.url);
              });

            return response;
          })
          .catch(error => {
            console.error('❌ Error en fetch:', error);
            // Puedes retornar una página de error personalizada aquí
            return new Response('Error de conexión', {
              status: 408,
              headers: { 'Content-Type': 'text/plain' }
            });
          });
      })
  );
});

// Manejar mensajes del cliente
self.addEventListener('message', event => {
  if (event.data === 'skipWaiting') {
    self.skipWaiting();
  }
});

// Manejar sincronización en background
self.addEventListener('sync', event => {
  if (event.tag === 'sync-products') {
    console.log('🔄 Sincronizando productos...');
    event.waitUntil(syncProducts());
  }
});

// Función para sincronizar productos (ejemplo)
function syncProducts() {
  return Promise.resolve();
}

// Manejar notificaciones push
self.addEventListener('push', event => {
  console.log('🔔 Notificación push recibida');
  
  const options = {
    body: event.data ? event.data.text() : 'Nueva actualización disponible',
    icon: 'https://img.icons8.com/color/96/000000/electrical.png',
    badge: 'https://img.icons8.com/color/96/000000/electrical.png',
    vibrate: [200, 100, 200],
    data: {
      dateOfArrival: Date.now(),
      primaryKey: 1
    },
    actions: [
      {
        action: 'explore',
        title: 'Abrir Catálogo',
        icon: 'https://img.icons8.com/color/96/000000/electrical.png'
      },
      {
        action: 'close',
        title: 'Cerrar',
        icon: 'https://img.icons8.com/color/96/000000/cancel.png'
      }
    ]
  };

  event.waitUntil(
    self.registration.showNotification('FerreEléctrica Yandrami', options)
  );
});

self.addEventListener('notificationclick', event => {
  console.log('🖱️ Notificación clickeada');
  event.notification.close();

  if (event.action === 'explore') {
    event.waitUntil(
      clients.openWindow('/')
    );
  }
});
