import { DocumentCategory } from '@/types/database';
import { SUPPORTED_CATEGORIES } from '@/lib/constants/categorization';

export interface CategoryDefinition {
  type: DocumentCategory;
  description: string;
}

export class CategoryRegistry {
  private readonly categories = new Map<DocumentCategory, CategoryDefinition>();

  constructor() {
    this.register({
      type: 'Projects',
      description: 'Software applications, repositories, capstones, architecture reports.',
    });
    this.register({
      type: 'Skills',
      description: 'Skill certifications, technical badges, competency assessments.',
    });
    this.register({
      type: 'Certifications',
      description: 'Formal course and professional certifications (e.g. AWS, Coursera, Google).',
    });
    this.register({
      type: 'Internships',
      description: 'Employment verification letters, offer letters, internship certificates.',
    });
    this.register({
      type: 'Achievements',
      description: 'Hackathon awards, competitions, honors, leadership recognitions.',
    });
    this.register({
      type: 'Academics',
      description: 'Transcripts, university grade sheets, degree certificates, research papers.',
    });
  }

  public register(def: CategoryDefinition): void {
    this.categories.set(def.type, def);
  }

  public get(type: DocumentCategory): CategoryDefinition | undefined {
    return this.categories.get(type);
  }

  public getAll(): CategoryDefinition[] {
    return Array.from(this.categories.values());
  }

  public isValidCategory(category: string): category is DocumentCategory {
    return SUPPORTED_CATEGORIES.includes(category as DocumentCategory);
  }
}
