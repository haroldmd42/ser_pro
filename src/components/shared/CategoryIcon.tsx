import React from 'react';
import {
  Award,
  BookCheck,
  ClipboardCheck,
  FileCode2,
  FileSpreadsheet,
  FlaskConical,
  Layers,
  Presentation,
} from 'lucide-react';
import { TaskCategoryType } from '@/core/types/database.types';

interface CategoryIconProps {
  category: TaskCategoryType;
  className?: string;
}

export const CategoryIcon: React.FC<CategoryIconProps> = ({
  category,
  className = 'w-4 h-4',
}) => {
  switch (category) {
    case 'parcial':
      return <ClipboardCheck className={className} />;
    case 'trabajo_final':
      return <Award className={className} />;
    case 'quiz':
      return <BookCheck className={className} />;
    case 'proyecto':
      return <FileCode2 className={className} />;
    case 'taller':
      return <FileSpreadsheet className={className} />;
    case 'laboratorio':
      return <FlaskConical className={className} />;
    case 'exposicion':
      return <Presentation className={className} />;
    case 'otro':
    default:
      return <Layers className={className} />;
  }
};
