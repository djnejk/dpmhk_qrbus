self.addEventListener('push', e => {
	const data = e.data.json();
  
	self.registration.showNotification(data.title, {
	  body:  data.body,
	  icon:  data.icon,
	  badge: data.badge,
	  actions: data.actions,    
	  data:   { url: data.url }  
	});
  });
  
  
  self.addEventListener('notificationclick', event => {
	const {action, notification} = event;
  
	if (!action) {
	  notification.close();
	  return;
	}
  
	if (action === 'prolong') {
	  const target = notification.data?.url || '/';
  
	  event.waitUntil(                
		clients.matchAll({type:'window', includeUncontrolled:true})
		  .then(clientsArr => {
			for (const client of clientsArr) {
			  if (client.url === target && 'focus' in client) {
				return client.focus();
			  }
			}
			return clients.openWindow(target);
		  })
	  );
	  notification.close();
	}
  });
  