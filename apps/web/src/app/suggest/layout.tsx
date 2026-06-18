import type { Metadata } from 'next';

export const metadata: Metadata = {
  title: 'Suggest an idea | Vox Amoris MIS',
  description:
    'Anonymously propose suggestions or rules to help improve the Vox Amoris choir. / Tanga inama cyangwa amategeko mu ibanga kugira ngo umuryango w\'abakristu ube mwiza.',
};

export default function SuggestLayout({ children }: { children: React.ReactNode }) {
  return children;
}
