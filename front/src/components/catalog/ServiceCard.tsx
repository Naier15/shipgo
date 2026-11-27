"use client";
import { Fragment, useLayoutEffect, useMemo, useRef, useState } from "react";
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import type { Service } from "@/dto/document";
import Viewer from "@/components/document/Viewer";
import { CATEGORY_ICON_BY_ID, DEFAULT_CATEGORY_ICON } from "@/lib/categoryIcons";
import { cn } from '@/lib/utils';

const CARD_IMAGE_CLASS = "max-h-52 w-full rounded-xl object-contain";
const CARD_IMAGE_EMPTY_CLASS = "flex min-h-20 w-full items-center justify-center rounded-xl text-y-first";

const MAX_LINES_CLASS: Record<number, string> = {
  6: "max-h-[calc(1.625em*6)]",
  10: "max-h-[calc(1.625em*10)]",
};

function CardDescription({
  text,
  fillHeight = false,
  maxLines,
}: {
  text?: string | null;
  fillHeight?: boolean;
  maxLines?: number;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const [faded, setFaded] = useState(false);
  const paragraphs = useMemo(
    () => (text ?? "").split(/\n\n+/).map((paragraph) => paragraph.trim()).filter(Boolean),
    [text],
  );

  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) {
      return;
    }

    const update = () => {
      setFaded(el.scrollHeight > el.clientHeight + 1);
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, [text, fillHeight, maxLines, paragraphs]);

  if (paragraphs.length === 0) {
    return null;
  }

  return (
    <div
      className={cn(
        "relative mt-1 min-w-0",
        fillHeight && "min-h-0 flex-1",
      )}
    >
      <div
        ref={ref}
        className={cn(
          "min-w-0 overflow-hidden text-justify text-sm text-w-second leading-relaxed",
          maxLines != null ? MAX_LINES_CLASS[maxLines] : null,
          fillHeight && "h-full",
        )}
      >
        {paragraphs.map((paragraph, index) => (
          <Fragment key={index}>
            {index > 0 ? (
              <>
                <br />
                <br />
              </>
            ) : null}
            {paragraph.split("\n").map((line, lineIndex) => (
              <Fragment key={lineIndex}>
                {lineIndex > 0 ? <br /> : null}
                {line}
              </Fragment>
            ))}
          </Fragment>
        ))}
      </div>
      {faded ? (
        <div
          aria-hidden
          className="pointer-events-none absolute inset-x-0 bottom-0 h-12 bg-linear-to-t from-b-second from-5% via-b-second/60 to-transparent group-hover:from-b-first group-hover:via-b-first/20"
        />
      ) : null}
    </div>
  );
}

const ServiceCard = (
  props: {
    service: Service;
    index: number;
    onClick?: () => void;
    variant?: "default" | "welcome";
    className?: string;
  }
) => {
  const isWelcomeVariant = props.variant === "welcome";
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
        "group flex h-full min-w-0 flex-col cursor-pointer glass-card p-4 hover-scale hover:border border-y-first rounded-4xl transition-all duration-200 hover:scale-105 hover:shadow-[0_0_8px_#FFEA70] hover:bg-b-first",
        isWelcomeVariant && "xl:h-auto xl:self-start xl:flex-row xl:items-start xl:gap-6 xl:hover:scale-[1.02]",
        props.className,
      )}
    >
      <div
        className={cn(
          "relative shrink-0 rounded-xl",
          !isWelcomeVariant && "flex items-center justify-center overflow-hidden",
          isWelcomeVariant && "flex items-center justify-center xl:flex xl:w-[30%] xl:max-w-xs xl:items-start xl:justify-center",
        )}
      >
        <Viewer
          document={primaryDocument}
          imageClassName={cn(
            CARD_IMAGE_CLASS,
            isWelcomeVariant && "xl:max-h-48 xl:w-full xl:rounded-xl xl:object-contain xl:object-left xl:block",
          )}
          emptyClassName={CARD_IMAGE_EMPTY_CLASS}
          emptyIconClassName="size-10 shrink-0"
        />
      </div>

      <div
        className={cn(
          "mt-2 flex min-h-0 min-w-0 flex-1 flex-col overflow-hidden",
          isWelcomeVariant && "xl:mt-0",
        )}
      >
        <div className="flex shrink-0 flex-row items-center justify-start gap-2">
          <div className="flex items-center justify-center rounded-xl text-y-first">
            <CategoryIcon className="m-1 h-7 w-7" />
          </div>
          <h3 className="min-w-0 flex-1 line-clamp-2 text-lg font-semibold leading-snug">{props.service.title} hello</h3>
        </div>
        <CardDescription
          text={props.service.description}
          fillHeight={!isWelcomeVariant}
          maxLines={isWelcomeVariant ? 6 : 10}
        />
      </div>
    </motion.div>
  );
};

export default ServiceCard;
