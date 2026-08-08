import { SUPPORTED_RELATIONSHIP_TYPES, SupportedRelationshipType } from '@/lib/constants/relationships';

export interface RelationshipDefinition {
  type: SupportedRelationshipType;
  description: string;
  allowedSourceCategories: string[];
  allowedTargetCategories: string[];
}

export class RelationshipRegistry {
  private readonly definitions = new Map<SupportedRelationshipType, RelationshipDefinition>();

  constructor() {
    this.register({
      type: 'certification_enables_skill',
      description: 'A formal certification validates or enables a verified technical skill or competency.',
      allowedSourceCategories: ['Certifications', 'Academics'],
      allowedTargetCategories: ['Skills', 'Projects'],
    });
    this.register({
      type: 'skill_used_in_project',
      description: 'A technical skill or framework was actively utilized to build a project or capstone.',
      allowedSourceCategories: ['Skills', 'Certifications'],
      allowedTargetCategories: ['Projects'],
    });
    this.register({
      type: 'project_led_to_internship',
      description: 'Project experience or portfolio work directly contributed to securing an internship or role.',
      allowedSourceCategories: ['Projects', 'Skills', 'Certifications'],
      allowedTargetCategories: ['Internships'],
    });
    this.register({
      type: 'internship_suggests_career_path',
      description: 'Industry internship experience suggests a career specialization trajectory.',
      allowedSourceCategories: ['Internships'],
      allowedTargetCategories: ['Projects', 'Achievements', 'Academics'],
    });
    this.register({
      type: 'achievement_recognizes_project',
      description: 'A hackathon award, competition prize, or honor recognizes a specific project or paper.',
      allowedSourceCategories: ['Achievements'],
      allowedTargetCategories: ['Projects', 'Academics'],
    });
  }

  public register(def: RelationshipDefinition): void {
    this.definitions.set(def.type, def);
  }

  public get(type: SupportedRelationshipType): RelationshipDefinition | undefined {
    return this.definitions.get(type);
  }

  public isValidType(type: string): type is SupportedRelationshipType {
    return SUPPORTED_RELATIONSHIP_TYPES.includes(type as SupportedRelationshipType);
  }
}
