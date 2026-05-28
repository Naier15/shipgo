"use client";


interface MotoProps {
    logo_text: string;
    description: string | string[];
}

const Moto = (props: MotoProps) => {
    return (
        <span className="gap-2 flex justify-center">
            <span className="text-lg self-center">{props.logo_text}</span>
            <span className="text-lg self-center text-y-first"> | </span>
            <span className="self-center text-xs lg:text-md wrap-break-word">{props.description}</span>
        </span>
    )
}

export default Moto;