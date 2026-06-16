/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export enum EducationLevel {
  MAM_NON = 'Mầm non',
  TIEU_HOC = 'Tiểu học',
  THCS = 'THCS',
  THPT = 'THPT'
}

export enum SKKNTemplate {
  LOAI_A = 'SKKN loại A (Xuất sắc)',
  CHUAN_BO = 'SKKN chuẩn Bộ GD&ĐT',
  BAO_CAO_GIAI_PHAP = 'Báo cáo giải pháp giáo dục',
  DE_TAI_NCKH = 'Đề tài nghiên cứu khoa học sư phạm ứng dụng'
}

export interface GeneratorConfig {
  level: string;
  subject: string;
  pages: string;
  template: string;
  topicTitle: string;
  topicDescription?: string;
}

export interface ChatMessage {
  role: 'user' | 'model';
  text: string;
}

export interface PlagiarismCheckResult {
  score: number; // typical simulated score (e.g. 96% unique content)
  clichesCount: number;
  clicheList: { phrase: string; suggestion: string; reason: string }[];
  styleAnalysis: {
    academicTone: string;
    consistency: string;
    formattingStatus: string;
  };
  recommendations: string[];
}

export interface TopicSuggestion {
  title: string;
  subtitle: string;
  description: string;
  outlineBrief: string;
}
