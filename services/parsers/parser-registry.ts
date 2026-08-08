import { DocumentFileType } from '@/types/database';
import { BaseParser } from './base.parser';
import { CertificateParser } from './certificate.parser';
import { ResumeParser } from './resume.parser';
import { ProjectParser } from './project.parser';
import { InternshipParser } from './internship.parser';
import { GenericParser } from './generic.parser';

export class ParserRegistry {
  private readonly parsers = new Map<string, BaseParser>();
  private readonly fallbackParser: BaseParser;

  constructor() {
    this.fallbackParser = new GenericParser();
    this.register(new CertificateParser());
    this.register(new ResumeParser());
    this.register(new ProjectParser());
    this.register(new InternshipParser());
    this.register(this.fallbackParser);
  }

  public register(parser: BaseParser): void {
    this.parsers.set(parser.supportedType, parser);
  }

  public resolve(fileType: DocumentFileType): BaseParser {
    const parser = this.parsers.get(fileType);
    if (parser) {
      return parser;
    }
    return this.fallbackParser;
  }
}
