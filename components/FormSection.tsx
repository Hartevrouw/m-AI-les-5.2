
import React from 'react';
import { COLORS } from '../constants';

interface FormSectionProps {
  title: string;
  children: React.ReactNode;
}

const FormSection: React.FC<FormSectionProps> = ({ title, children }) => {
  return (
    <div className="mb-8 border border-gray-200 rounded-lg overflow-hidden bg-white shadow-sm">
      <div 
        className="px-4 py-3 text-white font-bold tracking-wider"
        style={{ backgroundColor: COLORS.primary }}
      >
        {title.toUpperCase()}
      </div>
      <div className="p-4 md:p-6">
        {children}
      </div>
    </div>
  );
};

export default FormSection;
