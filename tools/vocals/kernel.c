/* MIDI-Beat vocal activity: the arithmetic of the network, compiled to WebAssembly SIMD by build.py.
 * Pictures are stored as height (time) x width (frequency) x channels. Original MIDI-Beat code, MIT. */
#include <wasm_simd128.h>
typedef v128_t v;
#define L(p) wasm_v128_load(p)
#define S(p,x) wasm_v128_store(p,x)
#define MA(a,b,c) wasm_f32x4_add(a,wasm_f32x4_mul(b,c))
/* One output pixel = sum over the taps of (input pixel x weights). w is [tap][output block][input][16]. */
static void pixel(float*restrict out,const float**src,const float**wt,int taps,int I,int O,const float*bias){
  for(int o=0;o<O;o+=16){
    v a=L(bias+o),b=L(bias+o+4),c=L(bias+o+8),d=L(bias+o+12);
    for(int t=0;t<taps;t++){const float*x=src[t],*w=wt[t]+(long)o*I;
      for(int i=0;i<I;i++,w+=16){v s=wasm_v128_load32_splat(x+i);a=MA(a,s,L(w));b=MA(b,s,L(w+4));c=MA(c,s,L(w+8));d=MA(d,s,L(w+12));}}
    S(out+o,a);S(out+o+4,b);S(out+o+8,c);S(out+o+12,d);}
}
/* Single output channel: plain dot products, w is [tap][input]. */
static void single(float*out,const float**src,const float**wt,int taps,int I,float bias){
  v a=wasm_f32x4_splat(0),b=a;
  for(int t=0;t<taps;t++){const float*x=src[t],*w=wt[t];for(int i=0;i<I;i+=8){a=MA(a,L(x+i),L(w+i));b=MA(b,L(x+i+4),L(w+i+4));}}
  a=wasm_f32x4_add(a,b);*out=bias+wasm_f32x4_extract_lane(a,0)+wasm_f32x4_extract_lane(a,1)+wasm_f32x4_extract_lane(a,2)+wasm_f32x4_extract_lane(a,3);
}
/* 5x5 convolution, step 2, one extra row/column before the picture (TensorFlow "same"). */
__attribute__((export_name("down"))) void down(const float*in,int H,int W,int I,const float*w,const float*bias,int O,float*out,int y0,int y1){
  const float*src[25],*wt[25];
  for(int y=y0;y<y1;y++)for(int x=0;x<W/2;x++){int n=0;
    for(int ky=0;ky<5;ky++){int iy=2*y+ky-1;if(iy<0||iy>=H)continue;
      for(int kx=0;kx<5;kx++){int ix=2*x+kx-1;if(ix<0||ix>=W)continue;src[n]=in+((long)iy*W+ix)*I;wt[n++]=w+(long)(ky*5+kx)*I*O;}}
    pixel(out+((long)y*(W/2)+x)*O,src,wt,n,I,O,bias);}
}
/* The matching enlargement: each output pixel gathers the input pixels that reach it. */
__attribute__((export_name("up"))) void up(const float*in,int H,int W,int I,const float*w,const float*bias,int O,float*out,int y0,int y1){
  const float*src[9],*wt[9];
  for(int y=y0;y<y1;y++)for(int x=0;x<W*2;x++){int n=0;
    for(int ky=(y+1)&1;ky<5;ky+=2){int iy=(y+1-ky)/2;if(y+1<ky||iy>=H)continue;
      for(int kx=(x+1)&1;kx<5;kx+=2){int ix=(x+1-kx)/2;if(x+1<kx||ix>=W)continue;src[n]=in+((long)iy*W+ix)*I;wt[n++]=w+(long)(ky*5+kx)*I*O;}}
    if(O==1)single(out+(long)y*W*2+x,src,wt,n,I,bias[0]);else pixel(out+((long)y*W*2+x)*O,src,wt,n,I,O,bias);}
}
/* y = slope(x*gain+shift) going down, y = max(x,0)*gain+shift going up. Written into a wider picture (stride, offset). */
__attribute__((export_name("shape"))) void shape(const float*in,int n,int C,const float*gain,const float*shift,int leaky,float*out,int stride,int offset){
  const v z=wasm_f32x4_splat(0),k=wasm_f32x4_splat(.2f);out+=offset;
  if(C==1){for(int p=0;p<n;p++){float x=in[p];x=x>0?x:0;out[(long)p*stride]=x*gain[0]+shift[0];}return;}
  for(int p=0;p<n;p++,in+=C,out+=stride)for(int c=0;c<C;c+=4){v x=L(in+c),g=L(gain+c),s=L(shift+c);
    if(leaky){x=MA(s,x,g);x=wasm_v128_bitselect(x,wasm_f32x4_mul(x,k),wasm_f32x4_gt(x,z));}else x=MA(s,wasm_f32x4_max(x,z),g);S(out+c,x);}
}
__attribute__((export_name("copy"))) void copy(const float*in,int n,int C,float*out,int stride){for(int p=0;p<n;p++,in+=C,out+=stride)for(int c=0;c<C;c+=4)S(out+c,L(in+c));}
/* Last layer: 4x4, dilation 2, two outputs (left, right mask before the sigmoid). */
__attribute__((export_name("last"))) void last(const float*in,int H,int W,const float*w,const float*bias,float*out){
  for(int y=0;y<H;y++)for(int x=0;x<W;x++)for(int o=0;o<2;o++){float s=bias[o];
    for(int ky=0;ky<4;ky++){int iy=y+ky*2-3;if(iy<0||iy>=H)continue;for(int kx=0;kx<4;kx++){int ix=x+kx*2-3;if(ix<0||ix>=W)continue;s+=in[(long)iy*W+ix]*w[o*16+ky*4+kx];}}
    out[((long)y*W+x)*2+o]=s;}
}
