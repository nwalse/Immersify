export default function Group() {
  return (
    <div className="relative size-full">
      <div className="absolute flex h-[73px] items-center justify-center left-0 top-0 w-[368px]">
        <div className="-scale-y-100 flex-none">
          <div className="bg-[#2d2f36] h-[73px] rounded-[500px] w-[368px]" />
        </div>
      </div>
      <div className="absolute flex h-[73px] items-center justify-center left-0 top-0 w-[171px]">
        <div className="-scale-y-100 flex-none">
          <div className="bg-[#d9d9d9] h-[73px] rounded-[500px] w-[171px]" />
        </div>
      </div>
      <div className="absolute flex items-center justify-center left-[101px] size-[64px] top-[5px]">
        <div className="-scale-y-100 flex-none">
          <div className="bg-[#242424] opacity-73 rounded-[500px] size-[64px]" />
        </div>
      </div>
      <p className="-translate-x-1/2 absolute font-['Inter:Medium',sans-serif] font-medium leading-[19.5px] left-[260px] not-italic text-[20px] text-center text-white top-[27px] tracking-[0.2238px]">{`Immersify Mode `}</p>
      <div className="absolute flex h-[73px] items-center justify-center left-0 top-[99px] w-[368px]">
        <div className="-scale-y-100 flex-none">
          <div className="bg-[#2d2f36] h-[73px] rounded-[500px] w-[368px]" />
        </div>
      </div>
      <div className="absolute flex h-[73px] items-center justify-center left-0 top-[99px] w-[171px]">
        <div className="-scale-y-100 flex-none">
          <div className="bg-[#d9d9d9] h-[73px] rounded-[500px] w-[171px]" />
        </div>
      </div>
      <p className="-translate-x-1/2 absolute font-['Inter:Medium',sans-serif] font-medium leading-[19.5px] left-[260.5px] not-italic text-[20px] text-center text-white top-[126px] tracking-[0.2238px]">{`Rotate Mode `}</p>
      <div className="absolute flex items-center justify-center left-[5px] size-[64px] top-[104px]">
        <div className="-scale-y-100 flex-none">
          <div className="bg-[#242424] opacity-73 rounded-[500px] size-[64px]" />
        </div>
      </div>
    </div>
  );
}