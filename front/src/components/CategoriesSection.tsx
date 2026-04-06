"use client";

const CategoriesSection = (props: { children: React.ReactNode }) => {
    return (
      <div className="rounded-lg bg-w-first overflow-hidden m-2">
        <div className="flex justify-between items-center px-4 py-3 bg-b-second">
          <span className="font-medium m-auto text-y-first">Категории</span>
        </div>
        <div className="p-4 space-y-3 text-sm">{props.children}</div>
      </div>
    );
};

export default CategoriesSection;