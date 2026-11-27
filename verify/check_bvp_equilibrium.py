"""Three independent routes must agree: the eigenvalue algorithm (8x8 eig + 10x10 solve), the closed form,
and a collocation solution of the original boundary-value problem. Global force balance is checked as well:
the force carried by each spring layer must equal the applied load."""
import numpy as np
from ref import *
np.set_printoptions(precision=6, suppress=True, linewidth=160)
PI=np.pi
cases=[(10,10,50,0.6),(10,10,5,0.6),(10,10,0.5,0.6),(1,1,1,0.6),(0.3,2,8,0.8),(5,0.1,3,0.6),(2,16,3,0.6),(0.5,0.5,20,0.4)]
th=np.linspace(0,PI,181)
for (l1,l2,l3,rho) in cases:
    T=thesis_solver(l1,l2,l3,rho,force=1.0,thetas=th)
    C=closed_form(l1,l2,l3,rho,force=1.0,thetas=th)
    S=bvp_solver(l1,l2,l3,rho,1.0)
    yb=S.sol(th)
    sc=max(np.abs(T['v']).max(),1e-300)
    e_tc=max(np.abs(T[k]-C[k]).max()/max(np.abs(T[k]).max(),1e-300) for k in ['u','v','u1','v1','u2','v2','u3','v3','u4','v4'])
    e_bv=max(np.abs(yb[0]-C['u']).max(), np.abs(yb[5]-C['v']).max())/sc
    # global equilibrium:  F = (l2^2/pi) int_0^pi u cos ;  F = (1/pi) int_0^pi (v-u) cos
    tt=np.linspace(0,PI,20001); CC=closed_form(l1,l2,l3,rho,force=1.0,thetas=tt)
    eq1=l2**2/PI*np.trapezoid(CC['u']*np.cos(tt),tt)
    eq2=1/PI*np.trapezoid((CC['v']-CC['u'])*np.cos(tt),tt)
    iu=np.trapezoid(CC['u'],tt); iv=np.trapezoid(CC['v'],tt)
    # eigenvalues: thesis eig vs closed form
    g1,g2=C['g']; ev=[]
    for g in (g1,g2):
        al,be=ab_from_g(g); ev+= [al+1j*be, al-1j*be, -al+1j*be, -al-1j*be]
    ev=np.array(sorted(ev,key=lambda z:(round(z.real,9),round(z.imag,9))))
    et=np.array(sorted(T['eig'],key=lambda z:(round(z.real,9),round(z.imag,9))))
    print(f"l=({l1},{l2},{l3}) rho={rho}: s_thesis={T['s']:.9f} s_closed={C['s']:.9f} bvp_ok={S.status==0} | "
          f"rel err thesis-closed={e_tc:.1e} bvp-closed={e_bv:.1e} | equil F: {eq1:.6f} {eq2:.6f} | int u,v: {iu:.1e} {iv:.1e} | eig diff {np.abs(ev-et).max():.1e}")
