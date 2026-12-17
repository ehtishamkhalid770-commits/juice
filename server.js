const express = require('express');
const path = require('path');

const app = express();
const PORT = Number(process.env.PORT) || 3000;
const HOST = '0.0.0.0';

app.use('/assets', express.static(path.join(__dirname, 'assets'), {
  maxAge: '1y',
  immutable: true,
}));

app.use('/vendor', express.static(path.join(__dirname, 'vendor'), {
  maxAge: '1y',
  immutable: true,
}));

app.use(express.static(__dirname, {
  extensions: ['html'],
}));

app.use((req, res, next) => {
  if (req.method !== 'GET') return next();
  res.sendFile(path.join(__dirname, 'index.html'));
});

app.listen(PORT, HOST, () => {
  console.log(`Berrio static server listening on http://${HOST}:${PORT}`);
});
