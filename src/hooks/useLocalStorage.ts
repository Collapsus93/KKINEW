import { useState, useEffect } from 'react';
import { AppState, SalesData } from '../types';

export const useLocalStorage = (): [AppState, (state: AppState) => void] => {
  const [state, setState] = useState<AppState>({
    representatives: [],
    salesData: {}
  });

  useEffect(() => {
    const savedReps = localStorage.getItem('representatives');
    const savedSales = localStorage.getItem('salesData');

    const representatives = savedReps ? JSON.parse(savedReps).map((rep: any) => ({
      ...rep,
      successRate: rep.successRate || 0,
      trainingCompletionDate: rep.trainingCompletionDate || undefined
    })) : [];

    let salesData: Record<string, SalesData> = {};
    if (savedSales) {
      try {
        const parsed = JSON.parse(savedSales);
        // Приводим к нужной структуре (защита от неполных данных)
        Object.keys(parsed).forEach(key => {
          const s = parsed[key];
          salesData[key] = {
            representativeId: s.representativeId || key,
            creditCards: {
              offers: Number(s.creditCards?.offers) || 0,
              issuance: Number(s.creditCards?.issuance) || 0,
              utilization: Number(s.creditCards?.utilization) || 0
            },
            simCards: {
              offers: Number(s.simCards?.offers) || 0,
              tariffPayments: Number(s.simCards?.tariffPayments) || 0,
              tariffPaymentPercent: Number(s.simCards?.tariffPaymentPercent) || 0
            },
            investments: {
              offers: Number(s.investments?.offers) || 0,
              accountOpening: Number(s.investments?.accountOpening) || 0,
              utilization: Number(s.investments?.utilization) || 0
            },
            dataUpdate: Number(s.dataUpdate) || 0
          };
        });
      } catch (error) {
        console.error('Error parsing sales data:', error);
        salesData = {};
      }
    }

    setState({ representatives, salesData });
  }, []);

  const updateState = (newState: AppState) => {
    setState(newState);
    localStorage.setItem('representatives', JSON.stringify(newState.representatives));
    localStorage.setItem('salesData', JSON.stringify(newState.salesData));
  };

  return [state, updateState];
};