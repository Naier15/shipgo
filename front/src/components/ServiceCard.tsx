"use client";
import { motion } from 'framer-motion';
import { useInView } from 'react-intersection-observer';
import { Service } from '@/components/ServiceSection';
import { Handshake } from 'lucide-react';
import Photo from '@/ui/Photo';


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

  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 20 }}
      animate={inView ? { opacity: 1, y: 0 } : { opacity: 0, y: 20 }}
      transition={{ duration: 0.5, delay: props.index * 0.1 }}
      onClick={props.onClick}
      className="cursor-pointer glass-card p-8 hover-scale hover:border border-y-first rounded-4xl transition-all duration-200 hover:scale-105 hover:shadow-[0_0_8px_#FFEA70] hover:bg-b-first"
    >
      <Photo document={props.service.documents.find(doc => doc.primary)} />
      <div className="mt-4 flex flex-row items-center justify-start gap-2">
        <div className="rounded-xl flex items-center justify-center text-y-first">
          <Handshake className="w-8 h-8 m-2" />
        </div>
        <h3 className="text-xl font-semibold">{props.service.title}</h3>
      </div>
      <p className="text-w-second">{props.service.description}</p>
    </motion.div>
  );
};

export default ServiceCard;