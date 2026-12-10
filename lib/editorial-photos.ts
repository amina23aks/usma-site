import sources from '../docs/data/editorial-photo-sources.json';

export type EditorialPhoto = {
  key:string;src:string;width:number;height:number;bytes:number;title:string;
  author:string;license:string;licenseUrl:string;source:string;original:string;
  date:string;checkedAt:string;changes:string;sourceMetadataDate?:string;
  usmaKit:boolean;display:{position:string;zoom:number};
};
// One source register for attribution and local image presentation. No runtime hotlinks.
export const editorialPhotos: readonly EditorialPhoto[] = sources;
