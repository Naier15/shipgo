"use client";
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Service } from '@/components/ServiceSection';
import Viewer from '@/components/Viewer';
import { CATEGORY_ICON_BY_ID, DEFAULT_CATEGORY_ICON } from "@/lib/categoryIcons";
import { cn } from '@/lib/utils';

/** auto — высота по картинке; minmax — текст забирает остаток карточки */
const CARD_GRID_ROWS = "grid-rows-[auto_0fr_minmax(0,1fr)]";
const CARD_IMAGE_CLASS = "max-h-52 w-full rounded-xl object-contain";


const ServiceCard = (
  props: {
    service: Service;
    index: number;
    onClick?: () => void;
  }
) => {
  const [ref, inView] = useInView({
    triggerOnce: true,
    threshold: 0.1,
  });

  const CategoryIcon = CATEGORY_ICON_BY_ID[props.service.category.id] ?? DEFAULT_CATEGORY_ICON;
  const primaryDocument = props.service.documents.find((doc) => doc.primary);
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, delay: props.index * 0.1 }}
      onClick={props.onClick}
      className={cn(
        "grid h-full min-h-80 min-w-0 cursor-pointer glass-card p-4 hover-scale hover:border border-y-first rounded-4xl transition-all duration-200 hover:scale-105 hover:shadow-[0_0_8px_#FFEA70] hover:bg-b-first",
        CARD_GRID_ROWS,
      )}
    >
      <div className="relative flex min-h-0 items-center justify-center overflow-hidden rounded-xl">
        <Viewer
          isFullscreen
          document={primaryDocument}
          imageClassName={CARD_IMAGE_CLASS}
        />
      </div>

      <div aria-hidden />

      <div className="flex min-h-0 min-w-0 mt-2 flex-col overflow-hidden">
        <div className="flex shrink-0 flex-row items-center justify-start gap-2">
          <div className="flex items-center justify-center rounded-xl text-y-first">
            <CategoryIcon className="m-1 h-7 w-7" />
          </div>
          <h3 className="min-w-0 flex-1 line-clamp-2 text-lg font-semibold leading-snug">{props.service.title}</h3>
        </div>
        <p className="mt-1 min-h-0 min-w-0 max-w-full flex-1 overflow-x-hidden overflow-y-auto wrap-break-word text-justify text-sm text-w-second whitespace-pre-line leading-relaxed">
          {props.service.description}
        </p>
      </div>
    </motion.div>
  );
};

export default ServiceCard;
