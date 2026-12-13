import { ScaledFileUpload } from "@/features/file-upload";
import { useInView } from "@/hooks/useInView";
import { SectionHeading } from "./SectionHeading";
import { useT } from "@/i18n";

/** The cloud uploader, on its own. */
export function WorkflowSection() {
    const t = useT();
    const [ref, inView] = useInView<HTMLElement>();
    return (
        <section id="how-it-works" ref={ref} data-inview={inView} aria-labelledby="workflow-title" className="scroll-mt-20 py-20 md:py-24">
            <div className="page-container">
                <SectionHeading id="workflow-title" badge={t.workflow.badge} title={t.workflow.title} description={t.workflow.description} />
                <ScaledFileUpload className="reveal mt-12 md:mt-14" />
            </div>
        </section>
    );
}
