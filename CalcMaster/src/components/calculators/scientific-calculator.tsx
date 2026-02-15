'use client'

import React, { useState, useEffect } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { useUser, useFirestore } from '@/firebase';
import { collection, addDoc, serverTimestamp } from 'firebase/firestore';
import { errorEmitter } from '@/firebase/error-emitter';
import { FirestorePermissionError } from '@/firebase/errors';

const ScientificCalculator = ({ initialData }: { initialData?: { expression: string | null, result: string | null } }) => {
  const { user } = useUser();
  const firestore = useFirestore();

  const [display, setDisplay] = useState('0');
  const [expression, setExpression] = useState('');
  
  useEffect(() => {
    if (initialData) {
      setDisplay(initialData.result || '0');
      setExpression(initialData.expression || '');
    }
  }, [initialData]);

  const addToHistory = (calculation: string) => {
    if (user && firestore) {
      const historyRef = collection(firestore, 'users', user.uid, 'scientific-history');
      const historyData = {
        calculation,
        createdAt: serverTimestamp(),
      };
      addDoc(historyRef, historyData).catch((serverError) => {
        const permissionError = new FirestorePermissionError({
          path: historyRef.path,
          operation: 'create',
          requestResourceData: historyData,
        });
        errorEmitter.emit('permission-error', permissionError);
      });
    }
  };

  const handleButtonClick = (value: string) => {
    if (display === 'Error') {
      setDisplay('0');
      setExpression('');
    }

    switch (value) {
      case 'C':
        setDisplay('0');
        setExpression('');
        break;
      case 'AC':
        setDisplay('0');
        setExpression('');
        break;
      case '←':
        if (display.length > 1) {
          setDisplay(display.slice(0, -1));
          setExpression(expression.slice(0, -1));
        } else {
          setDisplay('0');
          setExpression('');
        }
        break;
      case '=':
        try {
          // A slightly safer eval by limiting scope
          const result = new Function('return ' + expression.replace('^', '**').replace('÷', '/').replace('×', '*'))();
          if (isNaN(result) || !isFinite(result)) {
            setDisplay('Error');
            setExpression('');
          } else {
            const resultStr = String(result);
            const historyEntry = `${expression} = ${resultStr}`;
            setDisplay(resultStr);
            addToHistory(historyEntry);
            setExpression(resultStr);
          }
        } catch (error) {
          setDisplay('Error');
          setExpression('');
        }
        break;
      case 'sin':
      case 'cos':
      case 'tan':
      case 'log':
      case 'ln':
      case '√':
        handleFunction(value);
        break;
      case 'x²':
        try {
          const res = String(Math.pow(Number(display), 2));
          setDisplay(res);
          setExpression(res);
        } catch { setDisplay('Error'); setExpression(''); }
        break;
      case 'π':
        setDisplay(String(Math.PI));
        setExpression(String(Math.PI));
        break;
      case '%':
        setDisplay(String(Number(display) / 100));
        setExpression(String(Number(display) / 100));
        break;
      default: // numbers and operators
        if (display === '0' && !'./*+-^'.includes(value)) {
          setDisplay(value);
          setExpression(value);
        } else {
          setDisplay(display + value);
          setExpression(expression + value);
        }
        break;
    }
  };
  
  const handleFunction = (func: string) => {
    try {
      const num = Number(display);
      let result;
      switch (func) {
        case 'sin': result = Math.sin(num * Math.PI / 180); break; // degrees to radians
        case 'cos': result = Math.cos(num * Math.PI / 180); break;
        case 'tan': result = Math.tan(num * Math.PI / 180); break;
        case 'log': result = Math.log10(num); break;
        case 'ln': result = Math.log(num); break;
        case '√': result = Math.sqrt(num); break;
        default: result = num;
      }
      const resultStr = String(result);
      setDisplay(resultStr);
      setExpression(resultStr);
    } catch {
      setDisplay('Error');
      setExpression('');
    }
  };

  useEffect(() => {
    const handleKeyDown = (event: KeyboardEvent) => {
      const { key } = event;
      if (!/^[0-9.+\-*/=^()cC←\s]|Backspace|Enter|Escape$/.test(key)) {
        event.preventDefault();
      }

      if (key >= '0' && key <= '9') {
        handleButtonClick(key);
      } else if (key === '.') {
        handleButtonClick('.');
      } else if (key === '+') {
        handleButtonClick('+');
      } else if (key === '-') {
        handleButtonClick('-');
      } else if (key === '*') {
        handleButtonClick('×');
      } else if (key === '/') {
        handleButtonClick('÷');
      } else if (key === '^') {
        handleButtonClick('^');
      } else if (key === '(') {
        handleButtonClick('(');
      } else if (key === ')') {
        handleButtonClick(')');
      } else if (key === '=' || key === 'Enter') {
        handleButtonClick('=');
      } else if (key === 'Backspace') {
        handleButtonClick('←');
      } else if (key === 'Escape') {
        handleButtonClick('C');
      } else if (key.toLowerCase() === 'c') {
        handleButtonClick('C');
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [handleButtonClick]);


  const buttons = [
    '(', ')', 'sin', 'cos', 'tan',
    'x²', '√', 'ln', 'log', 'C',
    '7', '8', '9', '÷', '%',
    '4', '5', '6', '×', 'π',
    '1', '2', '3', '-', '^',
    '0', '.', '=', '+', '←'
  ];

  const getButtonVariant = (btn: string): "default" | "secondary" | "destructive" | "outline" => {
    if ('÷×-+=^'.includes(btn)) return 'default';
    if ('()sincostanx²√lnlogπ%'.includes(btn)) return 'secondary';
    if (btn === 'C' || btn === '←') return 'destructive';
    if (!isNaN(parseInt(btn)) || btn === '.') return 'outline';
    return 'secondary';
  };

  return (
    <Card className="glassmorphic">
      <CardContent className="p-2 sm:p-4">
        <div className="bg-background/50 rounded-lg p-4 mb-4 text-right">
          <div className="text-muted-foreground break-all h-6 text-sm">{expression || ' '}</div>
          <div className="text-3xl sm:text-4xl font-bold break-all">{display}</div>
        </div>
        <div className="grid grid-cols-5 gap-1 sm:gap-2">
          {buttons.map((btn, i) => (
            <Button
              key={i}
              onClick={() => handleButtonClick(btn)}
              variant={getButtonVariant(btn)}
              className="h-14 sm:h-16 text-lg sm:text-xl font-bold"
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

export default ScientificCalculator;
