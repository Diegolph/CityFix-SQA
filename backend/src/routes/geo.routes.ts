import { Router } from 'express';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import type { MunicipalitiesDto } from '@cityfix/shared';

// Datos de OpenStreetMap (ODbL), fijos: se leen una vez.
const file = path.join(__dirname, '../data/municipios.json');
const municipalities = JSON.parse(readFileSync(file, 'utf8')) as MunicipalitiesDto;

export const geoRouter = Router();
geoRouter.get('/municipalities', (_req, res) => {
  res.set('Cache-Control', 'public, max-age=86400').json(municipalities);
});
