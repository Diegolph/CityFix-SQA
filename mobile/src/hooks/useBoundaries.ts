import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useState } from 'react';
import { reportsService } from '../services/reports.service';
import type { MunicipalitiesDto } from '../types';

const KEY = 'showMunicipalities';

/** Límites municipales (con copia local) y la preferencia de mostrarlos. */
export function useBoundaries() {
  const [municipalities, setMunicipalities] = useState<MunicipalitiesDto | null>(null);
  const [show, setShow] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    AsyncStorage.getItem(KEY).then((v) => setShow(v === '1')).catch(() => {});
    reportsService.municipalities()
      .then(({ data }) => setMunicipalities(data))
      .catch(() => setError('No se pudieron cargar los límites municipales.'));
  }, []);

  const toggle = () => {
    setShow(!show);
    void AsyncStorage.setItem(KEY, show ? '0' : '1');
  };

  return { municipalities, show, toggle, error };
}
