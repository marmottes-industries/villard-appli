import { useCallback, useEffect, useState } from 'react';
import { AxiosError } from 'axios';
import { weatherApi, type WeatherForecast } from '@/src/api/weather';
import { useProperties } from '@/src/stores/properties';

export type AsyncState = 'idle' | 'loading' | 'error' | 'success';

export function useWeather() {
  const { activePropertyIri } = useProperties();
  const [data, setData] = useState<WeatherForecast | null>(null);
  const [state, setState] = useState<AsyncState>('idle');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    // `/api/weather` répond 422 sans `property` dès qu'on est multi-logements :
    // tant qu'aucun logement n'est actif, on n'appelle pas.
    if (!activePropertyIri) {
      setData(null);
      setState('idle');
      setErrorMessage(null);
      return;
    }
    setState('loading');
    setErrorMessage(null);
    try {
      const { data: forecast } = await weatherApi.get(activePropertyIri);
      setData(forecast);
      setState('success');
    } catch (err) {
      setState('error');
      setErrorMessage(formatError(err));
    }
  }, [activePropertyIri]);

  // Recharge au montage et à chaque bascule de logement.
  useEffect(() => {
    fetch();
  }, [fetch]);

  return { data, state, errorMessage, fetch };
}

function formatError(err: unknown): string {
  if (err instanceof AxiosError) {
    if (err.code === 'ERR_NETWORK') return 'Impossible de joindre le serveur.';
  }
  return 'Météo indisponible pour le moment.';
}
