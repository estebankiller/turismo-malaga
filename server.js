const express = require('express');
const path = require('path');
const app = express();
const PORT = process.env.PORT || 3000;

// Servir archivos estáticos desde la carpeta 'public'
app.use(express.static(path.join(__dirname, 'public')));

// Ruta de la API para obtener el GeoJSON
app.get('/api/monumentos', (req, res) => {
    res.sendFile(path.join(__dirname, 'monumentos.geojson'));
});

app.listen(PORT, () => {
    console.log(`Servidor corriendo en http://localhost:${PORT}`);
});