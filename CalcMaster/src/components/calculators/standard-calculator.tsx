'use client';

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useUser, useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { useTranslation } from '@/lib/i18n/use-translation';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const StandardCalculator = ({ initialData }: { initialData?: { result: string | null } }) => {
  const { user } = useUser();
  const firestore = useFirestore();
  const { t } = useTranslation();

  const [display, setDisplay] = useState('0');
  const [currentValue, setCurrentValue] = useState<string | null>(null);
  const [operator, setOperator] = useState<string | null>(null);
  const [previousValue, setPreviousValue] = useState<string | null>(null);
  
  useEffect(() => {
    if (initialData?.result) {
      setDisplay(initialData.result);
      setPreviousValue(initialData.result);
      setCurrentValue(null);
      setOperator(null);
    }
  }, [initialData]);

  const addToHistory = (calculation: string) => {
    if (user && firestore) {
      const historyRef = collection(firestore, 'users', user.uid, 'standard-history');
      const historyData = {
        calculation,
        createdAt: serverTimestamp(),
      };
      addDoc(historyRef, historyData)
        .catch((serverError) => {
          const permissionError = new FirestorePermissionError({
            path: historyRef.path,
            operation: 'create',
            requestResourceData: historyData,
          });
          errorEmitter.emit('permission-error', permissionError);
        });
    }
  };


  const handleNumberClick = (num: string) => {
    if (display === 'Error') {
      handleClear();
      return;
    }
    
    if (currentValue === null || currentValue === '0') {
      setCurrentValue(num);
      setDisplay(num);
    } else {
      const newValue = currentValue + num;
      setCurrentValue(newValue);
      setDisplay(newValue);
    }
  };

  const handleOperatorClick = (op: string) => {
    if (currentValue === null && previousValue === null) return;
    
    if (previousValue !== null && operator && currentValue !== null) {
      handleEquals(true);
      setOperator(op);
    } else {
      const valueToSet = currentValue !== null ? currentValue : previousValue;
      setPreviousValue(valueToSet);
      setCurrentValue(null);
      setOperator(op);
    }
  };

  const handleEquals = (isChaining = false) => {
    if (previousValue === null || operator === null || currentValue === null) return;

    const prev = parseFloat(previousValue);
    const curr = parseFloat(currentValue);
    let result = 0;

    switch (operator) {
      case '+':
        result = prev + curr;
        break;
      case '-':
        result = prev - curr;
        break;
      case '×':
        result = prev * curr;
        break;
      case '÷':
        if (curr === 0) {
          setDisplay('Error');
          setCurrentValue(null);
          setPreviousValue(null);
          setOperator(null);
          return;
        }
        result = prev / curr;
        break;
    }
    
    const resultStr = String(result);
    const historyEntry = `${previousValue} ${operator} ${currentValue} = ${resultStr}`;
    
    setDisplay(resultStr);
    
    if (!isChaining) {
      addToHistory(historyEntry);
      setPreviousValue(resultStr);
      setCurrentValue(null);
      setOperator(null);
    } else {
      setPreviousValue(resultStr);
      setCurrentValue(null);
      // operator is set by handleOperatorClick
    }
  };
  
  const handleClear = () => {
    if (currentValue !== null) {
      setCurrentValue(null);
      setDisplay(previousValue || '0');
    } else if (operator !== null) {
      setOperator(null);
      setCurrentValue(previousValue);
      setPreviousValue(null);
      setDisplay(previousValue || '0');
    } else {
      setDisplay('0');
      setCurrentValue(null);
      setPreviousValue(null);
    }
  };
  
  const handleAllClear = () => {
    setDisplay('0');
    setCurrentValue(null);
    setPreviousValue(null);
    setOperator(null);
  };

  const handleDecimal = () => {
    if (currentValue === null) {
      setCurrentValue('0.');
      setDisplay('0.');
    } else if (!currentValue.includes('.')) {
      setCurrentValue(currentValue + '.');
      setDisplay(currentValue + '.');
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { key } = event;
      event.preventDefault();

      if (key >= '0' && key <= '9') {
        handleNumberClick(key);
      } else if (key === '.') {
        handleDecimal();
      } else if (['+', '-', '*', '/'].includes(key)) {
        handleOperatorClick(key === '*' ? '×' : key === '/' ? '÷' : key);
      } else if (key === 'Enter' || key === '=') {
        handleEquals();
      } else if (key === 'Backspace') {
        handleClear();
      } else if (key === 'Escape') {
        handleAllClear();
      } else if (key === '%') {
        handleClick('%');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleNumberClick, handleDecimal, handleOperatorClick, handleEquals, handleClear, handleAllClear]);
  
  const getDisplayValue = () => {
    if (display === 'Error') return 'Error';
    let valueToFormat = display;
    if (currentValue === null && previousValue !== null) {
      valueToFormat = previousValue;
    } else if (currentValue !== null) {
      valueToFormat = currentValue;
    } else {
      valueToFormat = '0';
    }
    
    // Fallback to display if others are null
    if (valueToFormat === null) valueToFormat = display;

    try {
      const num = parseFloat(valueToFormat);
      if (isNaN(num)) return valueToFormat;

      return num.toLocaleString('en-US', {
        maximumFractionDigits: 10,
      }) + (valueToFormat.endsWith('.') ? '.' : '');
    } catch {
      return valueToFormat;
    }
  }
  
  const getExpression = () => {
      if (operator && previousValue) {
          return `${parseFloat(previousValue).toLocaleString()} ${operator} ${currentValue !== null ? parseFloat(currentValue).toLocaleString() : ''}`;
      }
      return '';
  }

  const buttons = [
    'AC', 'C', '%', '÷',
    '7', '8', '9', '×',
    '4', '5', '6', '-',
    '1', '2', '3', '+',
    '0', '.', '='
  ];

  const handleClick = (btn: string) => {
    if(!isNaN(parseInt(btn))) {
      handleNumberClick(btn);
    } else {
      switch(btn) {
        case '+':
        case '-':
        case '×':
        case '÷':
          handleOperatorClick(btn);
          break;
        case '=':
          handleEquals();
          break;
        case '.':
          handleDecimal();
          break;
        case 'C':
          handleClear();
          break;
        case 'AC':
          handleAllClear();
          break;
        case '%':
          if (currentValue) {
            let percentValue;
            if (previousValue && operator) {
              // Calculate percentage of the previous value
              percentValue = String(parseFloat(previousValue) * (parseFloat(currentValue) / 100));
            } else {
              // Calculate percentage of the current value itself
              percentValue = String(parseFloat(currentValue) / 100);
            }
            setCurrentValue(percentValue);
            setDisplay(percentValue);
          }
          break;
      }
    }
  };
  
  const getButtonVariant = (btn: string): "default" | "secondary" | "destructive" | "outline" => {
    if (['+', '-', '×', '÷', '='].includes(btn)) return 'default';
    if (['%'].includes(btn)) return 'secondary';
    if (['AC', 'C'].includes(btn)) return 'destructive';
    if (!isNaN(parseInt(btn)) || btn === '.') return 'outline';
    return 'secondary';
  };

  return (
    <Card className="glassmorphic">
      <CardContent className="p-2 sm:p-4">
        <div className="bg-background/50 rounded-lg p-4 mb-4 text-right">
          <div className="text-muted-foreground break-all h-6 text-sm">{getExpression()}</div>
          <div className="text-4xl sm:text-5xl font-bold break-all">{getDisplayValue()}</div>
        </div>
        <div className="grid grid-cols-4 gap-1 sm:gap-2">
          {buttons.map((btn) => (
            <Button
              key={btn}
              onClick={() => handleClick(btn)}
              variant={getButtonVariant(btn)}
              className={`h-16 sm:h-20 text-xl sm:text-2xl font-bold ${btn === '0' ? 'col-span-2' : ''}`}
              aria-label={btn}
            >
              {btn}
            </Button>
          ))}
        </div>
      </CardContent>
    </Card>
  );
};

export default StandardCalculator;
