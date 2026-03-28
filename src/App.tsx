import { useMemo, useState } from 'react';
import './App.css';
import { FileUpload } from './components/FileUpload';
import { MetricsCard } from './components/MetricsCard';
import { RepresentativeTable } from './components/RepresentativeTable';
import { useLocalStorage } from './hooks/useLocalStorage';
import {
  ProductType,
  Representative,
  SalesData,
  SalesReport,
  normalizeName,
  parseFullName,
} from './types';

function App() {
  const [state, setState] = useLocalStorage();

  const existingRepresentativeNames = useMemo(
    () => state.representatives.map(rep => rep.fullName),
    [state.representatives]
  );

  const salesData = state.salesData;

  const updateRepresentative = (updatedRepresentative: Representative) => {
    setState({
      ...state,
      representatives: state.representatives.map(rep =>
        rep.id === updatedRepresentative.id ? updatedRepresentative : rep
      ),
    });
  };

  const removeRepresentative = (id: string) => {
    if (!window.confirm('Вы уверены, что хотите удалить этого представителя?')) {
      return;
    }

    const { [id]: removed, ...newSalesData } = state.salesData;

    setState({
      representatives: state.representatives.filter(rep => rep.id !== id),
      salesData: newSalesData,
    });
  };

  const handleFileUpload = (
    reports: SalesReport[],
    productType: ProductType,
    newRepresentatives: string[]
  ) => {
    console.log('📥 Начало обработки загрузки:', {
      reportsCount: reports.length,
      productType,
      newRepresentativesCount: newRepresentatives.length,
    });

    let processed = 0;
    let skipped = 0;

    // Добавляем новых представителей
    const representativesToAdd: Representative[] = [];

    newRepresentatives.forEach(fullName => {
      const { firstName, lastName } = parseFullName(fullName);
      const representative: Representative = {
        id: Date.now().toString() + Math.random().toString(36).substr(2, 9),
        firstName,
        lastName,
        fullName: fullName.trim(),
        successRate: 0,
        courseProgress: 0,
      };
      representativesToAdd.push(representative);
    });

    // Создаём пустые SalesData для новых представителей
    const newRepresentativesData: Record<string, SalesData> = {};
    representativesToAdd.forEach(rep => {
      newRepresentativesData[rep.id] = {
        representativeId: rep.id,
        creditCards: { offers: 0, issuance: 0, utilization: 0 },
        simCards: { offers: 0, tariffPayments: 0, tariffPaymentPercent: 0 },
        investments: { offers: 0, accountOpening: 0, utilization: 0 },
        dataUpdate: 0,
      };
    });

    const updatedRepresentatives = [...state.representatives, ...representativesToAdd];
    const updatedSalesData = { ...state.salesData, ...newRepresentativesData };

    // Обрабатываем отчёты
    reports.forEach((report, index) => {
      console.log(`📋 Обработка отчета ${index + 1}:`, report);

      const representative = updatedRepresentatives.find(rep => {
        const normalizedRepName = normalizeName(rep.fullName);
        const normalizedReportName = normalizeName(report.representativeName);
        const normalizedAltName = normalizeName(`${rep.lastName} ${rep.firstName}`);

        return (
          normalizedRepName.toLowerCase() === normalizedReportName.toLowerCase() ||
          normalizedAltName.toLowerCase() === normalizedReportName.toLowerCase()
        );
      });

      if (representative) {
        console.log(`👤 Найден представитель: ${representative.fullName}`);

        if (productType === 'creditCards' && report.offers !== undefined && report.issuance !== undefined && report.utilization !== undefined) {
          updatedSalesData[representative.id] = {
            ...updatedSalesData[representative.id],
            creditCards: {
              offers: report.offers,
              issuance: report.issuance,
              utilization: report.utilization,
            }
          };
          processed++;
        } else if (productType === 'simCards' && report.offers !== undefined && report.tariffPayments !== undefined && report.tariffPaymentPercent !== undefined) {
          updatedSalesData[representative.id] = {
            ...updatedSalesData[representative.id],
            simCards: {
              offers: report.offers,
              tariffPayments: report.tariffPayments,
              tariffPaymentPercent: report.tariffPaymentPercent,
            }
          };
          processed++;
        } else if (productType === 'investments' && report.offers !== undefined && report.accountOpening !== undefined && report.utilization !== undefined) {
          updatedSalesData[representative.id] = {
            ...updatedSalesData[representative.id],
            investments: {
              offers: report.offers,
              accountOpening: report.accountOpening,
              utilization: report.utilization,
            }
          };
          processed++;
        } else if (productType === 'successRate' && report.successRate !== undefined) {
          const repIndex = updatedRepresentatives.findIndex(rep => rep.id === representative.id);
          if (repIndex !== -1) {
            updatedRepresentatives[repIndex] = {
              ...updatedRepresentatives[repIndex],
              successRate: report.successRate,
            };
          }
          processed++;
        } else if (productType === 'courseProgress' && report.courseProgress !== undefined) {
          const repIndex = updatedRepresentatives.findIndex(rep => rep.id === representative.id);
          if (repIndex !== -1) {
            updatedRepresentatives[repIndex] = {
              ...updatedRepresentatives[repIndex],
              courseProgress: report.courseProgress,
            };
          }
          processed++;
        } else if (productType === 'dataUpdate' && report.salesCount !== undefined) {
          updatedSalesData[representative.id] = {
            ...updatedSalesData[representative.id],
            dataUpdate: report.salesCount,
          };
          processed++;
        } else if (productType === 'completionData' && (report.trainingCompletionDate !== undefined || report.profileUrl !== undefined)) {
          const repIndex = updatedRepresentatives.findIndex(rep => rep.id === representative.id);
          if (repIndex !== -1) {
            const updatedRep = {
              ...updatedRepresentatives[repIndex],
              ...(report.trainingCompletionDate && { trainingCompletionDate: report.trainingCompletionDate }),
              ...(report.profileUrl && { profileUrl: report.profileUrl })
            };
            updatedRepresentatives[repIndex] = updatedRep;
          }
          processed++;
        } else {
          console.log(`❌ Не удалось обработать отчет для ${representative.fullName}:`, report);
          skipped++;
        }
      } else {
        console.log(`❌ Представитель не найден: "${report.representativeName}"`);
        skipped++;
      }
    });

    console.log('📈 Финальное состояние перед сохранением:', {
      representatives: updatedRepresentatives,
      salesData: updatedSalesData,
    });

    setState({
      representatives: updatedRepresentatives,
      salesData: updatedSalesData,
    });

    let message = `Обработано: ${processed} записей`;
    if (newRepresentatives.length > 0) {
      message += `\nДобавлено новых представителей: ${newRepresentatives.length}`;
    }
    if (skipped > 0) {
      message += `\nНе обработано: ${skipped} записей`;
    }
    alert(message);
  };

  return (
    <div className='App'>
      <div className='container'>
        <h1>📊 Кабинет контроля исполнителей</h1>

        <div className='controls'>
          {/* Форма ручного добавления удалена */}
          <FileUpload
            onUpload={handleFileUpload}
            existingRepresentativeNames={existingRepresentativeNames}
          />
        </div>

        <MetricsCard
          salesData={salesData}
          representatives={state.representatives}
        />

        <RepresentativeTable
          representatives={state.representatives}
          salesData={salesData}
          onRemove={removeRepresentative}
          onUpdate={updateRepresentative}
        />

        <div
          style={{
            marginTop: '20px',
            padding: '10px',
            background: '#f5f5f5',
            borderRadius: '5px',
          }}
        >
        </div>
      </div>
    </div>
  );
}

export default App;